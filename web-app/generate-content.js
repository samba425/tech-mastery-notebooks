const fs = require('fs');
const path = require('path');

function slugify(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function formatPdfTitle(fileName) {
  const base = fileName.replace(/\.pdf$/i, '');
  return base
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

// Import content structure directly (avoiding TS modules)
function getContentStructure() {
  return [
    { id: 'readme', title: '🏠 Welcome & Getting Started', path: '../README.md' },
    { id: 'start-here', title: '🚀 Quick Start Guide', path: '../START-HERE.md' },
    { id: 'learning-checkpoints', title: '✅ Learning Checkpoints (All Folders)', path: '../LEARNING-CHECKPOINTS.md' },
    { id: 'python-zero-to-hero', title: '🐍 Python Zero to Hero (Python + AI/ML)', path: '../guides/PYTHON-ZERO-TO-HERO.md' },
    { id: 'python-aiml-path', title: '↪ AI/ML path (moved)', path: '../guides/PYTHON-AIML-PATH.md' },
    { id: 'python-guide', title: '🐍 Python Complete Guide', path: '../guides/Python-Complete-Guide.md' },
    { id: 'js-now', title: 'JavaScript you write now', path: '../guides/js-ts/01-js-now.md' },
    { id: 'js-async', title: 'Async JavaScript', path: '../guides/js-ts/02-js-async.md' },
    { id: 'ts-types', title: 'TypeScript types that prevent bugs', path: '../guides/js-ts/03-ts-types.md' },
    { id: 'ts-project', title: 'A TypeScript project that typechecks', path: '../guides/js-ts/04-ts-project.md' },
    { id: 'javascript-guide', title: '⚡ JavaScript Complete Guide', path: '../guides/JavaScript-Complete-Guide.md' },
    { id: 'typescript-guide', title: '📘 TypeScript Complete Guide', path: '../guides/TypeScript-Complete-Guide.md' },
    { id: 'python-code', title: '🐍 Python Code Examples', path: '../code-examples/python-mastery-guide.py' },
    { id: 'fa-start', title: 'FastAPI — The first app', path: '../guides/python-fastapi/f01-start.md' },
    { id: 'fa-params', title: 'FastAPI — Path and query', path: '../guides/python-fastapi/f02-params.md' },
    { id: 'fa-models', title: 'FastAPI — Bodies and response models', path: '../guides/python-fastapi/f03-models.md' },
    { id: 'fa-errors', title: 'FastAPI — Status codes and errors', path: '../guides/python-fastapi/f04-errors.md' },
    { id: 'fa-depends', title: 'FastAPI — Dependencies', path: '../guides/python-fastapi/f05-depends.md' },
    { id: 'fa-async', title: 'FastAPI — Async routes', path: '../guides/python-fastapi/f06-async.md' },
    { id: 'fa-structure', title: 'FastAPI — Routers and layout', path: '../guides/python-fastapi/f07-structure.md' },
    { id: 'fa-database', title: 'FastAPI — Database', path: '../guides/python-fastapi/f08-database.md' },
    { id: 'fa-auth', title: 'FastAPI — API keys and JWT', path: '../guides/python-fastapi/f09-auth.md' },
    { id: 'fa-more', title: 'FastAPI — CORS, files, settings', path: '../guides/python-fastapi/f10-more.md' },
    { id: 'fa-test', title: 'FastAPI — Tests and running', path: '../guides/python-fastapi/f11-test.md' },
    { id: 'fa-interview', title: 'FastAPI — Interview questions', path: '../guides/python-fastapi/f12-interview.md' },
    { id: 'python-course', title: 'Python', path: '../guides/python-fastapi/python-course.md' },
    { id: 'fastapi-values', title: 'Python — values', path: '../guides/python-fastapi/01a-values.md' },
    { id: 'fastapi-collections', title: 'FastAPI — Python collections', path: '../guides/python-fastapi/01b-collections.md' },
    { id: 'fastapi-structure', title: 'FastAPI — Python structure', path: '../guides/python-fastapi/01c-structure.md' },
    { id: 'fastapi-control', title: 'FastAPI — Control flow', path: '../guides/python-fastapi/01d-control.md' },
    { id: 'fastapi-everyday', title: 'FastAPI — Everyday Python', path: '../guides/python-fastapi/01g-everyday.md' },
    { id: 'fastapi-classes', title: 'FastAPI — Classes', path: '../guides/python-fastapi/01h-classes.md' },
    { id: 'fastapi-failures', title: 'FastAPI — Failures and yield', path: '../guides/python-fastapi/01i-failures.md' },
    { id: 'fastapi-decorators', title: 'FastAPI — Decorators', path: '../guides/python-fastapi/01e-decorators.md' },
    { id: 'fastapi-async-python', title: 'FastAPI — Async Python', path: '../guides/python-fastapi/01f-async.md' },
    { id: 'fastapi-patterns', title: 'FastAPI — Python interview patterns', path: '../guides/python-fastapi/01j-patterns.md' },
    { id: 'python-interview', title: 'Python interview questions', path: '../guides/python-fastapi/01k-python-interview.md' },
    { id: 'fastapi-python', title: 'Python you use in an API', path: '../guides/python-fastapi/01-python.md' },
    { id: 'javascript-code', title: '⚡ JavaScript Code Examples', path: '../code-examples/javascript-mastery-guide.js' },
    { id: 'typescript-code', title: '📘 TypeScript Code Examples', path: '../code-examples/typescript-mastery-guide.ts' },
    { id: 'docker-guide', title: '🐳 Docker Zero to Hero', path: '../guides/Docker-Zero-to-Hero.md' },
    { id: 'terraform-guide', title: '🏗️ Terraform Zero to Hero', path: '../guides/Terraform-Zero-to-Hero.md' },
    { id: 'terraform-complete', title: '🏗️ Terraform Complete Mastery', path: '../guides/Terraform-Complete-Mastery-Guide.md' },
    { id: 'terraform-part2', title: '🏗️ Terraform Mastery Part 2', path: '../guides/Terraform-Complete-Mastery-Guide-Part2.md' },
    { id: 'ansible-guide', title: '📦 Ansible Zero to Hero', path: '../guides/Ansible-Zero-to-Hero.md' },
    { id: 'ai-ml-zero-to-hero', title: '🤖 AI/ML Zero to Hero — Enterprise Path', path: '../guides/ai_ml/AI-ML-ZERO-TO-HERO.md' },
    { id: 'statistics-for-ml', title: '📐 Statistics for ML', path: '../guides/ai_ml/STATISTICS-FOR-ML.md' },
    { id: 'pytorch-zero-to-hero', title: '🔥 PyTorch Zero to Hero', path: '../guides/ai_ml/PYTORCH-ZERO-TO-HERO.md' },
    { id: 'generative-ai-zero-to-hero', title: '🎨 Generative AI Zero to Hero', path: '../guides/ai_ml/GENERATIVE-AI-ZERO-TO-HERO.md' },
    { id: 'llm-apps-zero-to-hero', title: '🧠 LLM Apps — RAG, Agents, Langfuse', path: '../guides/ai_ml/LLM-APPS-ZERO-TO-HERO.md' },
    { id: 'prompt-engineering-zero-to-hero', title: '✍️ Prompt Engineering Zero to Hero (2026)', path: '../guides/ai_ml/prompt-engineering-zero-to-hero.md' },
    { id: 'rag-production-guide', title: '🏭 RAG in Production', path: '../guides/ai_ml/RAG-PRODUCTION-GUIDE.md' },
    { id: 'master-roadmap', title: '🗺️ ML/DS Complete Roadmap', path: '../guides/ai_ml/MASTER-ML-DS-COMPLETE-ROADMAP.md' },
    { id: 'learning-order', title: '📚 ML Learning Order Guide', path: '../guides/ai_ml/LEARNING-ORDER-GUIDE.md' },
    { id: 'ml-quick-ref', title: '📋 ML/DS Quick Reference', path: '../guides/ai_ml/ML-DS-QUICK-REFERENCE-CHEATSHEET.md' },
    { id: 'build-models', title: '🔬 Build ML Models From Scratch', path: '../guides/ai_ml/Build-ML-Models-From-Scratch-Complete-Guide.md' },
    { id: 'feature-engineering', title: '⚙️ Feature Engineering Complete Guide', path: '../guides/ai_ml/Feature-Engineering-Complete-Guide.md' },
    { id: 'nlp-guide', title: '📝 NLP Complete Guide', path: '../guides/ai_ml/NLP-Complete-Guide.md' },
    { id: 'computer-vision', title: '👁️ Computer Vision Complete Guide', path: '../guides/ai_ml/Computer-Vision-Complete-Guide.md' },
    { id: 'mlops-guide', title: '🚀 MLOps Production Complete Guide', path: '../guides/ai_ml/MLOps-Production-Complete-Guide.md' },
    { id: 'ai-agents', title: '🤖 AI Agents Complete Guide', path: '../guides/ai_ml/AI-Agents-Complete-Guide.md' },
    { id: 'llm-interview', title: '💬 LLM Interview Questions', path: '../guides/ai_ml/LLM-Interview-Questions-Complete.md' },
    { id: 'rag-interview', title: '🔍 RAG Interview Questions', path: '../guides/ai_ml/RAG-Interview-Questions-Complete.md' },
    { id: 'ai-ml-systems', title: '🧠 AI/ML Systems', path: '../infrastructure/ai-ml-systems.ipynb' },
    { id: 'cloud-devops', title: '☁️ Cloud & DevOps', path: '../infrastructure/cloud-devops.ipynb' },
    { id: 'database-design', title: '💾 Database Design', path: '../infrastructure/database-design.ipynb' },
    { id: 'data-structures-zero-to-hero', title: '📊 DSA Zero to Hero (Start Here)', path: '../system-design/DATA-STRUCTURES-ZERO-TO-HERO.md' },
    { id: 'complete-system-design', title: '📖 Complete System Design Guide', path: '../system-design/COMPLETE-SYSTEM-DESIGN-GUIDE.md' },
    { id: 'system-architecture', title: '🏛️ System Architecture Patterns', path: '../system-design/architecture/system-architecture-patterns.ipynb' },
    { id: 'hld-guide', title: '🎯 High-Level Design (HLD)', path: '../system-design/hld/system-design-hld.ipynb' },
    { id: 'lld-guide', title: '🔧 Low-Level Design (LLD)', path: '../system-design/lld/system-design-lld.ipynb' },
    { id: 'system-design-practice-track', title: '🎯 System Design Practice Track', path: '../system-design/SYSTEM-DESIGN-PRACTICE-TRACK.md' },
    { id: 'python-challenges', title: '🎯 Python Challenges', path: '../programming-challenges/python.challenges.ipynb' },
    { id: 'javascript-challenges', title: '🎯 JavaScript Challenges', path: '../programming-challenges/javascript.challenges.ipynb' },
    { id: 'career-roadmap', title: '🎯 Career Roadmap', path: '../docs/career-roadmap.md' },
    { id: 'interview-guide', title: '💼 Interview Guide', path: '../docs/interview-guide.md' },
    { id: 'master-roadmap-career', title: '🗺️ ML/DS Career Complete Roadmap', path: '../guides/ai_ml/MASTER-ML-DS-COMPLETE-ROADMAP.md' },
    { id: 'llm-interview-career', title: '💬 LLM Interview Questions', path: '../guides/ai_ml/LLM-Interview-Questions-Complete.md' },
    { id: 'rag-interview-career', title: '🔍 RAG Interview Questions', path: '../guides/ai_ml/RAG-Interview-Questions-Complete.md' },
    { id: 'system-design-career', title: '📖 Complete System Design Guide', path: '../system-design/COMPLETE-SYSTEM-DESIGN-GUIDE.md' },
    { id: 'python-challenges-career', title: '🎯 Python Coding Challenges', path: '../programming-challenges/python.challenges.ipynb' },
    { id: 'javascript-challenges-career', title: '🎯 JavaScript Coding Challenges', path: '../programming-challenges/javascript.challenges.ipynb' },
    { id: 'teaching-plan', title: '🎓 Python Teaching Plan (12 Days)', path: '../pythonclass/Python_Teaching_Plan_12_Days.md' },
    { id: 'part1-fundamentals', title: '📘 Part 1: Python Fundamentals (Hours 1-10)', path: '../pythonclass/Part1_Python_Fundamentals_Hours_1-10.md' },
    { id: 'part2-backend', title: '🔧 Part 2: Backend Development (Hours 11-20)', path: '../pythonclass/Part2_Backend_Development_Hours_11-20.md' },
    { id: 'part3-frontend', title: '🎨 Part 3: Frontend Development (Hours 21-30)', path: '../pythonclass/Part3_Frontend_Development_Hours_21-30.md' },
    { id: 'part4-advanced', title: '🚀 Part 4: Advanced Backend (Hours 31-40)', path: '../pythonclass/Part4_Advanced_Backend_Hours_31-40.md' },
    { id: 'python-demos', title: '🎮 Python Full-Stack Live Demos (21 Projects)', path: '../pythonclass/demo-projects/PYTHON-DEMOS.md' },
    { id: 'vedic-math', title: '🔢 Vedic Mathematics', path: '../vedic-mathematics-zero-to-hero.md' },
    
    // Big Data & Analytics Category
    { id: 'data-engineering', title: '🗄️ Data Engineering Zero to Hero', path: '../guides/big-data-analytics/Data-Engineering-Zero-to-Hero.md' },
    
    // Architecture & Design Category
    { id: 'event-driven-arch', title: '🏗️ Event-Driven Architecture Zero to Hero', path: '../guides/architecture-design/Event-Driven-Architecture-Zero-to-Hero.md' },
    { id: 'microservices', title: '🔧 Microservices Architecture Complete Guide', path: '../guides/architecture-design/microservices-complete-guide.md' },
    { id: 'kafka-queues', title: '📨 Kafka & Message Queues Zero to Hero', path: '../guides/architecture-design/kafka-message-queues-zero-to-hero.md' },
    
    // DevOps & Infrastructure Category
    { id: 'kubernetes-guide', title: '☸️ Kubernetes Zero to Hero', path: '../guides/devops-infrastructure/Kubernetes-Zero-to-Hero.md' },
    { id: 'load-balancing-ha', title: '🚀 Load Balancing & High Availability Zero to Hero', path: '../guides/devops-infrastructure/Load-Balancing-High-Availability-Zero-to-Hero.md' },
    { id: 'cicd-guide', title: '🔄 CI/CD Zero to Hero', path: '../guides/devops-infrastructure/cicd-zero-to-hero.md' },
    
    // Performance Engineering Category
    { id: 'performance-optimization', title: '⚡ Performance Optimization Complete Guide', path: '../guides/performance-engineering/Performance-Optimization-Complete-Guide.md' },
    
    // Cloud Platforms Category
  { id: 'cloud-zero-to-hero', title: '☁️ Cloud Zero to Hero (Start Here)', path: '../guides/cloud-platforms/CLOUD-ZERO-TO-HERO.md' },
  { id: 'aws-ml-genai-zero-to-hero', title: 'AWS ML & GenAI (SageMaker + Bedrock)', path: '../guides/cloud-platforms/AWS-ML-GENAI-ZERO-TO-HERO.md' },
  { id: 'gcp-cloud-zero-to-hero', title: 'GCP Cloud Zero to Hero', path: '../guides/cloud-platforms/GCP-CLOUD-ZERO-TO-HERO.md' },
  { id: 'aws-cloud', title: '☁️ AWS Cloud Zero to Hero', path: '../guides/cloud-platforms/aws-cloud-zero-to-hero.md' },
  { id: 'aws-cert-index', title: '📚 AWS Certification Master Guide', path: '../guides/cloud-platforms/README-AWS-Certifications.md' },
  { id: 'aws-cloud-practitioner', title: '📖 AWS Cloud Practitioner (CLF-C02)', path: '../guides/cloud-platforms/AWS-Cloud-Practitioner-Complete-Guide.md' },
  { id: 'aws-solutions-architect', title: '🏗️ AWS Solutions Architect (SAA-C03)', path: '../guides/cloud-platforms/AWS-Solutions-Architect-Associate-Guide.md' },
  { id: 'aws-saa-c03-solutions', title: 'AWS SAA-C03 Solutions Guide', path: '../guides/cloud-platforms/AWS_SAA-C03_Solutions.md' },
  { id: 'aws-quick-reference', title: '⚡ AWS Exam Quick Reference', path: '../guides/cloud-platforms/AWS-Exam-Quick-Reference-Cheatsheet.md' },
  { id: 'aws-roadmap', title: '🗺️ AWS Certification Roadmap', path: '../docs/aws-certification-roadmap.md' },
  { id: 'azure-cloud', title: '☁️ Azure Cloud Zero to Hero', path: '../guides/cloud-platforms/azure-cloud-zero-to-hero.md' },
    
    // Backend Development Category
    { id: 'nodejs-express', title: '🟢 Node.js & Express Zero to Hero', path: '../guides/backend-development/nodejs-express-zero-to-hero.md' },
    { id: 'rest-api', title: '🌐 REST API Development Zero to Hero', path: '../guides/backend-development/rest-api-development-zero-to-hero.md' },
    
    // Frontend Development Category
    { id: 'react-frontend', title: '⚛️ React Frontend Zero to Hero', path: '../guides/frontend-development/react-frontend-zero-to-hero.md' },
    { id: 'nextjs', title: '▲ Next.js Zero to Hero', path: '../guides/frontend-development/nextjs-zero-to-hero.md' },
    { id: 'flutter-dart', title: '📱 Flutter & Dart Complete Guide', path: '../guides/frontend-development/Flutter-Dart-Complete-Guide.md' },
    { id: 'fullstack-notes', title: '🌐 Full Stack Developer Training', path: '../guides/frontend-development/Full_Stack_Developer_Training_Notes.md' },
    
    // Databases Category
    { id: 'mongodb', title: '🍃 MongoDB Zero to Hero', path: '../guides/databases/mongodb-zero-to-hero.md' },
    { id: 'sql-databases', title: '💾 SQL Databases Zero to Hero', path: '../guides/databases/sql-databases-zero-to-hero.md' },
    { id: 'redis-caching', title: '🔴 Redis & Caching Zero to Hero', path: '../guides/databases/redis-caching-zero-to-hero.md' },
    
    // Fundamentals Category
    { id: 'dsa-zero-to-hero', title: 'DSA Zero to Hero (Complete)', path: '../system-design/DATA-STRUCTURES-ZERO-TO-HERO.md' },
    { id: 'git-github', title: '🌿 Git & GitHub Zero to Hero', path: '../guides/fundamentals/git-github-zero-to-hero.md' },
    { id: 'linux-cli', title: '🐧 Linux Command Line Zero to Hero', path: '../guides/fundamentals/linux-command-line-zero-to-hero.md' },
    
    // Security & Testing Category
    { id: 'security-practices', title: '🔒 Security Best Practices Zero to Hero', path: '../guides/security-testing/security-best-practices-zero-to-hero.md' },
    { id: 'testing-tdd', title: '🧪 Testing & TDD Zero to Hero', path: '../guides/security-testing/testing-tdd-zero-to-hero.md' },
    
    // LeetCode & Coding Challenges
    { id: 'leetcode-solutions', title: '💻 LeetCode Solutions', path: '../code-examples/leetcode_solve.md' },
  ];
}

/** Every sidebar item with a path must have a JSON file — sync from contentLoader.ts */
function extractSidebarEntriesFromContentLoader() {
  const loaderPath = path.join(__dirname, 'lib', 'contentLoader.ts');
  if (!fs.existsSync(loaderPath)) return [];

  const lines = fs.readFileSync(loaderPath, 'utf8').split('\n');
  const entries = [];
  let currentId = null;
  let currentTitle = null;

  for (const line of lines) {
    const idMatch = line.match(/^\s*id:\s*'([^']+)',/);
    const titleMatch = line.match(/^\s*title:\s*'([^']*)',/);
    const pathMatch = line.match(/^\s*path:\s*'([^']+)',/);

    if (idMatch) {
      currentId = idMatch[1];
      currentTitle = null;
    }
    if (titleMatch) {
      currentTitle = titleMatch[1];
    }
    if (pathMatch && currentId) {
      entries.push({
        id: currentId,
        title: currentTitle || currentId,
        path: pathMatch[1],
      });
      currentId = null;
      currentTitle = null;
    }
  }
  return entries;
}

function getAllContentItems() {
  const map = new Map();
  getContentStructure().forEach((item) => map.set(item.id, item));
  extractSidebarEntriesFromContentLoader().forEach((item) => map.set(item.id, item));
  return [...map.values()];
}

function loadContentFromFile(relativePath) {
  try {
    const fullPath = path.join(__dirname, relativePath);
    
    if (!fs.existsSync(fullPath)) {
      return `# Content Not Found\n\nThe file at \`${relativePath}\` could not be found.`;
    }

    const fileContent = fs.readFileSync(fullPath, 'utf8');
    
    // Handle Jupyter Notebooks
    if (relativePath.endsWith('.ipynb')) {
      try {
        const notebook = JSON.parse(fileContent);
        let markdownContent = '';
        
        if (notebook.cells && Array.isArray(notebook.cells)) {
          notebook.cells.forEach((cell) => {
            if (cell.cell_type === 'markdown') {
              const cellContent = Array.isArray(cell.source) ? cell.source.join('') : cell.source;
              markdownContent += cellContent + '\n\n';
            } else if (cell.cell_type === 'code') {
              const cellContent = Array.isArray(cell.source) ? cell.source.join('') : cell.source;
              const language = cell.metadata?.language || notebook.metadata?.language_info?.name || 'python';
              markdownContent += `\`\`\`${language}\n${cellContent}\n\`\`\`\n\n`;
            }
          });
        }
        
        return markdownContent || '# Empty Notebook';
      } catch (error) {
        return `# Error Parsing Notebook\n\nFailed to parse: ${error.message}`;
      }
    }
    
    // For Python/JS/TS files, wrap in code block
    if (relativePath.endsWith('.py') || relativePath.endsWith('.js') || relativePath.endsWith('.ts')) {
      const lang = relativePath.endsWith('.py') ? 'python' : relativePath.endsWith('.ts') ? 'typescript' : 'javascript';
      return `# Code Examples\n\n\`\`\`${lang}\n${fileContent}\n\`\`\``;
    }
    
    return fileContent;
  } catch (error) {
    return `# Error Loading Content\n\nError: ${error.message}`;
  }
}

function syncPdfContent(outputDir) {
  const pdfSourceDir = path.join(__dirname, '..', 'filesLearn');
  const pdfPublicDir = path.join(__dirname, 'public', 'pdfs');

  if (!fs.existsSync(pdfPublicDir)) {
    fs.mkdirSync(pdfPublicDir, { recursive: true });
  }

  if (!fs.existsSync(pdfSourceDir)) {
    fs.writeFileSync(path.join(outputDir, 'pdf-index.json'), JSON.stringify([]));
    console.log('ℹ No filesLearn directory found; skipped PDF sync');
    return [];
  }

  const pdfFiles = fs
    .readdirSync(pdfSourceDir)
    .filter((file) => file.toLowerCase().endsWith('.pdf'))
    .sort((a, b) => a.localeCompare(b));

  const pdfEntries = pdfFiles.map((fileName) => {
    const sourcePath = path.join(pdfSourceDir, fileName);
    const destinationPath = path.join(pdfPublicDir, fileName);
    fs.copyFileSync(sourcePath, destinationPath);

    return {
      id: `pdf-${slugify(fileName.replace(/\.pdf$/i, ''))}`,
      title: formatPdfTitle(fileName),
      fileName,
      pdfUrl: `/pdfs/${encodeURIComponent(fileName)}`,
      category: 'pdf-library',
      badge: 'PDF'
    };
  });

  fs.writeFileSync(path.join(outputDir, 'pdf-index.json'), JSON.stringify(pdfEntries));
  console.log(`✓ Synced ${pdfEntries.length} PDF file(s) from filesLearn`);
  return pdfEntries;
}

// Pre-generate content for all items
function generateStaticContent() {
  const outputDir = path.join(__dirname, 'public', 'content');
  
  // Create output directory
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const contentItems = getAllContentItems();
  const pdfEntries = syncPdfContent(outputDir);
  let successCount = 0;
  let errorCount = 0;
  
  console.log(`Generating content for ${contentItems.length + pdfEntries.length} items...`);
  
  contentItems.forEach(item => {
    try {
      const content = loadContentFromFile(item.path);
      const contentData = {
        id: item.id,
        title: item.title,
        content: content
      };
      
      const outputPath = path.join(outputDir, `${item.id}.json`);
      fs.writeFileSync(outputPath, JSON.stringify(contentData));
      successCount++;
      console.log(`✓ Generated: ${item.id}`);
    } catch (error) {
      errorCount++;
      console.error(`✗ Failed to generate ${item.id}: ${error.message}`);
    }
  });

  pdfEntries.forEach((pdfItem) => {
    try {
      const contentData = {
        id: pdfItem.id,
        title: pdfItem.title,
        description: `Read ${pdfItem.fileName} directly in the app`,
        category: pdfItem.category,
        badge: pdfItem.badge,
        fileType: 'pdf',
        pdfUrl: pdfItem.pdfUrl,
        content: `# ${pdfItem.title}\n\nUse the embedded viewer below, or [open/download the PDF](${pdfItem.pdfUrl}).`
      };

      const outputPath = path.join(outputDir, `${pdfItem.id}.json`);
      fs.writeFileSync(outputPath, JSON.stringify(contentData));
      successCount++;
      console.log(`✓ Generated: ${pdfItem.id}`);
    } catch (error) {
      errorCount++;
      console.error(`✗ Failed to generate ${pdfItem.id}: ${error.message}`);
    }
  });
  
  console.log(`\n✓ Successfully generated ${successCount}/${contentItems.length + pdfEntries.length} content files`);
  if (errorCount > 0) {
    console.log(`✗ Failed: ${errorCount} files`);
  }
}

generateStaticContent();
