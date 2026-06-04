const { spawn } = require("child_process");
const path = require("path");
const { once } = require("events");

async function scrape() {
  // Spawn the python process
  // Depending on your system, it might be 'python3' instead of 'python'
  const pythonProc = spawn("python", [path.join(__dirname, "scraper.py")]);

  let totalSaved = 0;

  pythonProc.stdout.on("data", (data) => {
    const text = data.toString();
    // Forward standard output to Node console
    process.stdout.write(text);
    
    const match = text.match(/__TOTAL_SAVED__=(\d+)/);
    if (match) {
      totalSaved = parseInt(match[1], 10);
    }
  });

  pythonProc.stderr.on("data", (data) => {
    // Forward standard errors to Node console
    process.stderr.write(data.toString());
  });

  // Wait for the close event using async/await and destructure the exit code
  const [code] = await once(pythonProc, "close");
  
  if (code !== 0) {
    throw new Error(`Python scraper exited with code ${code}`);
  }
  
  return totalSaved;
}

function parseTags(txt) {
  const SKILLS = [
    "react", "node", "python", "sql", "java", "javascript", "typescript",
    "vue", "angular", "django", "flask", "spring", "mongodb", "postgres",
    "mysql", "redis", "docker", "kubernetes", "aws", "azure", "gcp",
    "graphql", "rest", "html", "css", "git", "linux", "c++", "c#",
    "golang", "rust", "php", "rails", "express", "fastapi", "tensorflow",
    "pytorch", "spark", "kafka", "jenkins", "terraform", "nextjs", "nestjs",
  ];
  const low = txt.toLowerCase();
  return SKILLS.filter((sk) => {
    const re = new RegExp(`\\b${sk}\\b`);
    return re.test(low);
  });
}

module.exports = { scrape, parseTags };
