# Melora

An AI-powered studio applet built with modern web technologies.

## About

Melora is a TypeScript-based Next.js application that leverages Google's Generative AI (GenAI) to provide an interactive studio experience. The project integrates cutting-edge frontend technologies and styling frameworks to deliver a polished user interface.

## Tech Stack

- **Framework**: Next.js 15.4.9
- **Language**: TypeScript 5.9.3
- **UI Library**: React 19.2.1
- **Styling**: 
  - Tailwind CSS 4.1.11
  - PostCSS with Autoprefixer
  - Custom CSS animations
- **AI Integration**: Google GenAI SDK (@google/genai)
- **Components & Forms**:
  - React Hook Form with resolvers
  - Lucide React icons
  - Class Variance Authority for component variants
- **Animations**: Motion library for smooth transitions
- **Content**: React Markdown for rendering markdown content
- **Development**: ESLint for code quality, Firebase Tools

## Getting Started

### Prerequisites
- Node.js (latest version recommended)
- npm or yarn
- Gemini API Key (for AI features)

### Installation

1. Clone the repository:
```bash
git clone https://github.com/Aenansh/melora.git
cd melora
```

2. Install dependencies:
```bash
npm install
```

3. Set up your Gemini API key in `.env.local`:
```
GEMINI_API_KEY=your_api_key_here
```

### Development

Start the development server:
```bash
npm run dev
```

The application will be available at `http://localhost:3000`

### Building for Production

Build the application:
```bash
npm run build
```

Start the production server:
```bash
npm start
```

### Other Commands

- **Linting**: `npm run lint` - Check code quality with ESLint
- **Clean**: `npm run clean` - Clean Next.js build artifacts

## Language Composition

- **TypeScript**: 98.5%
- **JavaScript**: 1.4%
- **CSS**: 0.1%

## License

This project is currently unlicensed.

## Repository Info

- **Created**: March 6, 2026
- **Status**: Active
- **Visibility**: Public
- **Template**: Based on [Google AI Studio Repository Template](https://github.com/google-gemini/aistudio-repository-template)

## View in AI Studio

You can view and interact with this app in Google AI Studio:  
https://ai.studio/apps/e72e10fd-41ad-405c-9552-63c454470c37

## Contributing

Feel free to submit issues and pull requests to help improve the project.
