import axios from 'axios';
import FormData from 'form-data';
import fs from 'fs';
import path from 'path';

export class NetlifyService {
    private static NETLIFY_API = 'https://api.netlify.com/api/v1';
    // private static DEPLOY_KEY = process.env.NETLIFY_DEPLOY_KEY;
    private static DEPLOY_KEY = 'nfp_tLWiC5DX2fAub2os7FvLcBw65EyxZHsd436e';
    static async deploy(projectFiles: Map<string, string>): Promise<any> {
        // Create ZIP file from project structure
        const zipPath = await this.createZip(projectFiles);

        // Upload to Netlify
        const formData = new FormData();
        formData.append('file', fs.createReadStream(zipPath));

        const response = await axios.post(
            `${this.NETLIFY_API}/sites`,
            formData,
            {
                headers: {
                    ...formData.getHeaders(),
                    Authorization: `Bearer ${this.DEPLOY_KEY}`,
                },
            }
        );

        // Cleanup
        fs.unlinkSync(zipPath);

        return {
            site_id: response.data.id,
            site_name: response.data.name,
            url: response.data.url,
            admin_url: response.data.admin_url,
        };
    }

    private static async createZip(files: Map<string, string>): Promise<string> {
        // Implementation: Use archiver library to create ZIP
        // For now, returning placeholder
        return 'path/to/generated.zip';
    }
}