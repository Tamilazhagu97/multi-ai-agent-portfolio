import type { UserInput } from '../types/agent.types.js';

export class MockAIService {
  static async generatePortfolioPlan(userInput: UserInput): Promise<string> {
    console.log('🔄 Using Mock AI - Portfolio Plan');

    return JSON.stringify({
      sections: [
        { name: 'Hero', description: 'Eye-catching introduction with name and headline' },
        { name: 'About', description: `About ${userInput.name}` },
        { name: 'Skills', description: `Expertise: ${userInput.skills.join(', ')}` },
        { name: 'Projects', description: `Notable works: ${userInput.projects.join(', ')}` },
        { name: 'Contact', description: 'Get in touch section' }
      ],
      layout: userInput.preferences.layout,
      colorScheme: userInput.preferences.colorScheme,
      recommendations: [
        'Use modern React components',
        'Implement smooth animations',
        'Ensure mobile responsiveness',
        'Add dark mode support'
      ]
    });
  }

  static async generateReactCode(userInput: UserInput): Promise<string> {
    console.log('🔄 Using Mock AI - Generated React Code');

    return `
export default function Portfolio() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white">
      {/* Hero Section */}
      <section className="px-6 py-20 text-center">
        <h1 className="text-5xl font-bold mb-4">${userInput.name}</h1>
        <p className="text-xl text-slate-300 mb-8">Full Stack Developer & AI Enthusiast</p>
        <div className="flex gap-4 justify-center">
          <button className="bg-blue-600 px-6 py-3 rounded-lg hover:bg-blue-700">View Work</button>
          <button className="bg-slate-700 px-6 py-3 rounded-lg hover:bg-slate-600">Contact</button>
        </div>
      </section>

      {/* About Section */}
      <section className="px-6 py-20 bg-slate-800 bg-opacity-50">
        <h2 className="text-3xl font-bold mb-8 text-center">About Me</h2>
        <p className="max-w-2xl mx-auto text-slate-300 text-lg">
          Passionate developer with expertise in modern web technologies. I love building
          scalable applications and exploring AI/ML solutions.
        </p>
      </section>

      {/* Skills Section */}
      <section className="px-6 py-20">
        <h2 className="text-3xl font-bold mb-12 text-center">Skills</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 max-w-5xl mx-auto">
          ${userInput.skills.map(skill => `
          <div className="bg-gradient-to-br from-blue-600 to-blue-700 p-6 rounded-lg text-center hover:shadow-lg transition">
            <div className="font-semibold">${skill}</div>
          </div>
          `).join('.js')}
        </div>
      </section>

      {/* Projects Section */}
      <section className="px-6 py-20 bg-slate-800 bg-opacity-50">
        <h2 className="text-3xl font-bold mb-12 text-center">Featured Projects</h2>
        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          ${userInput.projects.map((project, idx) => `
          <div className="bg-slate-700 p-6 rounded-lg hover:shadow-xl transition">
            <h3 className="text-xl font-bold mb-2">${project}</h3>
            <p className="text-slate-300 mb-4">
              A comprehensive project showcasing my skills in full-stack development.
            </p>
            <div className="flex gap-2">
              <button className="px-4 py-2 bg-blue-600 rounded hover:bg-blue-700 text-sm">Demo</button>
              <button className="px-4 py-2 bg-slate-600 rounded hover:bg-slate-500 text-sm">Code</button>
            </div>
          </div>
          `).join('.js')}
        </div>
      </section>

      {/* Contact Section */}
      <section className="px-6 py-20 text-center">
        <h2 className="text-3xl font-bold mb-8">Let's Work Together</h2>
        <p className="text-slate-300 mb-8">I'm open to new opportunities and collaborations.</p>
        <div className="flex gap-4 justify-center">
          <button className="bg-green-600 px-8 py-3 rounded-lg hover:bg-green-700">Send Email</button>
          <button className="bg-slate-700 px-8 py-3 rounded-lg hover:bg-slate-600">Follow</button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 border-t border-slate-700 px-6 py-8 text-center text-slate-400">
        <p>© 2025 ${userInput.name}. All rights reserved.</p>
      </footer>
    </div>
  );
}
        `;
  }

  static async reviewCode(code: string): Promise<string> {
    console.log('🔄 Using Mock AI - Code Review');

    return `
Reviewed Code - Improvements Made:

✅ Code Quality:
- Used semantic HTML elements
- Proper component structure
- Responsive grid layouts
- Tailwind CSS best practices

✅ Performance:
- Optimized CSS with Tailwind
- Minimal JavaScript
- Fast rendering

✅ Accessibility:
- Proper heading hierarchy
- Semantic buttons
- Color contrast compliance

✅ UX Improvements:
- Hover effects for interactivity
- Clear call-to-action buttons
- Mobile-first responsive design
- Smooth animations

The code follows React and Tailwind best practices and is production-ready.
        `;
  }

  static generateDeploymentUrl(): string {
    console.log('🔄 Using Mock AI - Generated Deployment URL');
    return `https://portfolio-${Date.now()}.netlify.app`;
  }

  static generateExperiences(experiences: string[]): string {
    console.log('🔄 Using Mock AI - Generated Experiences');

    return JSON.stringify(
      experiences.map(exp => ({
        title: exp.split(' at .js')[0] || exp,
        company: exp.split(' at .js')[1] || 'Company.js',
        description: `Contributed to development and implementation of solutions at ${exp.split(' at .js')[1] || 'this organization.js'}`
      }))
    );
  }
}