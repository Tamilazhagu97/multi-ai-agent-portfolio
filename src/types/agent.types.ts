export interface UserInput {
    name: string;
    skills: string[];
    experiences: string[];
    projects: string[];
    preferences: {
        colorScheme: 'dark' | 'light';
        layout: 'minimal' | 'creative';
        sections: string[];
    };
}

export interface AgentOutput {
    agentName: string;
    status: 'pending' | 'processing' | 'completed' | 'failed';
    output: string | object | any;
    timestamp: string;
    error?: string;
}

export interface PortfolioState {
    sessionId: string;
    userInput: UserInput;
    plan?: AgentOutput;
    code?: AgentOutput;
    tests?: AgentOutput;
    review?: AgentOutput;
    deployment?: AgentOutput;
    generatedCode?: string;
    liveUrl?: string;
}

export interface NetlifyDeployResponse {
    site_id: string;
    site_name: string;
    url: string;
    admin_url: string;
}