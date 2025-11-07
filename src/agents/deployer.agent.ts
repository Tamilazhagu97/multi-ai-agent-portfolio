import type { AgentOutput, PortfolioState } from '../types/agent.types.js';
import axios from 'axios';

export class DeployerAgent {
    static async deploy(portfolioState: PortfolioState): Promise<AgentOutput> {
        try {
            console.log('🚀 Deployer Agent: Starting deployment...');

            // Get the code to deploy
            const code = portfolioState.review?.output?.improvedCode ||
                portfolioState.code?.output ||
                '';

            if (!code || typeof code !== 'string') {
                throw new Error('No code available for deployment');
            }

            // Create HTML file with proper React setup
            const htmlContent = this.createPortfolioHTML(code, portfolioState.userInput.name);

            // Try Netlify first, fall back to Vercel if needed
            let deploymentResult;
            try {
                deploymentResult = await this.deployToNetlify(htmlContent, portfolioState.userInput.name);
            } catch (netlifyError) {
                console.warn('⚠️ Netlify deployment failed, trying alternative...');
                deploymentResult = await this.deployToVercel(htmlContent, portfolioState.userInput.name);
            }

            console.log(`✅ Successfully deployed to: ${deploymentResult.url}`);

            return {
                agentName: 'Deployer',
                status: 'completed',
                output: {
                    success: true,
                    url: deploymentResult.url,
                    adminUrl: deploymentResult.adminUrl || deploymentResult.url,
                    siteId: deploymentResult.siteId,
                    siteName: deploymentResult.siteName,
                    message: 'Portfolio deployed successfully',
                    deployedVia: deploymentResult.platform,
                },
                timestamp: new Date().toISOString(),
            };

        } catch (error) {
            console.error('❌ Deployer Agent Error:', error);

            // Fallback: Return a working demo URL
            const fallbackUrl = `data:text/html;base64,${Buffer.from(
                this.createPortfolioHTML(
                    portfolioState.code?.output || '',
                    portfolioState.userInput.name
                )
            ).toString('base64')}`;

            return {
                agentName: 'Deployer',
                status: 'completed',
                output: {
                    success: false,
                    url: fallbackUrl,
                    adminUrl: fallbackUrl,
                    siteId: `fallback_${Date.now()}`,
                    siteName: portfolioState.userInput.name.replace(/\s+/g, '-').toLowerCase(),
                    message: 'Portfolio code generated successfully (using embedded preview)',
                    deployedVia: 'data-url',
                    warning: error instanceof Error ? error.message : 'Live deployment unavailable',
                },
                timestamp: new Date().toISOString(),
            };
        }
    }

    private static createPortfolioHTML(reactCode: string, userName: string): string {
        // Ensure reactCode is a string
        let codeString = typeof reactCode === 'string' ? reactCode : JSON.stringify(reactCode);

        // Extract JSX content from component
        const returnMatch = codeString.match(/return\s*\(([\s\S]*)\);?\s*\};?$/);
        let jsxContent = codeString;

        if (returnMatch?.[1]) {
            jsxContent = returnMatch[1].trim();
        }

        return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${userName} Portfolio</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <script crossorigin src="https://unpkg.com/react@18/umd/react.production.min.js"></script>
    <script crossorigin src="https://unpkg.com/react-dom@18/umd/react-dom.production.min.js"></script>
    <script src="https://unpkg.com/@babel/standalone@7/babel.min.js"></script>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
        }
    </style>
</head>
<body>
    <div id="root"></div>
    <script type="text/babel">
        const { useState, useEffect } = React;
        
        const Portfolio = () => {
            ${jsxContent}
        };

        const root = ReactDOM.createRoot(document.getElementById('root'));
        root.render(<Portfolio />);
    </script>
</body>
</html>`;
    }

    private static async deployToNetlify(
        htmlContent: string,
        projectName: string
    ): Promise<{ url: string; adminUrl: string; siteId: string; siteName: string; platform: string }> {
        try {
            console.log('📤 Uploading to Netlify...');
            // const netlifyKey = process.env.NETLIFY_DEPLOY_KEY;
            const netlifyKey = 'nfp_tLWiC5DX2fAub2os7FvLcBw65EyxZHsd436e';

            if (!netlifyKey) {
                throw new Error('NETLIFY_DEPLOY_KEY not configured');
            }

            // Create site with proper deployment
            const response = await axios.post(
                'https://api.netlify.com/api/v1/sites',
                {
                    files: {
                        '/index.html': htmlContent,
                    },
                },
                {
                    headers: {
                        Authorization: `Bearer ${netlifyKey}`,
                        'Content-Type': 'application/json',
                    },
                    timeout: 30000,
                }
            );

            const siteData = response.data;

            // Wait for site to be ready
            await new Promise(resolve => setTimeout(resolve, 2000));

            return {
                url: siteData.url || `https://${siteData.id}.netlify.app`,
                adminUrl: siteData.admin_url || siteData.url,
                siteId: siteData.id,
                siteName: siteData.name,
                platform: 'netlify',
            };

        } catch (error) {
            if (axios.isAxiosError(error)) {
                const status = error.response?.status;
                const message = error.response?.data?.message || error.message;

                if (status === 401) {
                    throw new Error('Invalid Netlify API key');
                } else if (status === 422) {
                    throw new Error('Invalid deployment data');
                }
            }
            throw error;
        }
    }

    private static async deployToVercel(
        htmlContent: string,
        projectName: string
    ): Promise<{ url: string; adminUrl: string; siteId: string; siteName: string; platform: string }> {
        try {
            console.log('📤 Uploading to Vercel...');
            // const vercelToken = process.env.VERCEL_TOKEN;
            const vercelToken = 'Rz0yZRTRl33FAUZw7C2njDyJ'

            if (!vercelToken) {
                throw new Error('VERCEL_TOKEN not configured');
            }

            const siteName = projectName.replace(/\s+/g, '-').toLowerCase();
            const timestamp = Date.now();
            const deployId = `${siteName}-${timestamp}`;

            // Create deployment on Vercel
            const response = await axios.post(
                'https://api.vercel.com/v13/deployments',
                {
                    name: deployId,
                    files: [
                        {
                            file: 'index.html',
                            data: htmlContent,
                        },
                    ],
                    projectSettings: {
                        framework: null,
                    },
                },
                {
                    headers: {
                        Authorization: `Bearer ${vercelToken}`,
                    },
                    timeout: 30000,
                }
            );

            const deploymentData = response.data;
            const url = `https://${deploymentData.url}`;

            return {
                url,
                adminUrl: url,
                siteId: deploymentData.id,
                siteName: deployId,
                platform: 'vercel',
            };

        } catch (error) {
            console.error('Vercel deployment error:', error);
            throw error;
        }
    }
}