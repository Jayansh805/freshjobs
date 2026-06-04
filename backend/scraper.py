import os
import hashlib
import re
import time
import psycopg2
from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from bs4 import BeautifulSoup
from urllib.parse import urljoin
from dotenv import load_dotenv

load_dotenv()

SKILLS = [
  "react", "node", "python", "sql", "java", "javascript", "typescript",
  "vue", "angular", "django", "flask", "spring", "mongodb", "postgres",
  "mysql", "redis", "docker", "kubernetes", "aws", "azure", "gcp",
  "graphql", "rest", "html", "css", "git", "linux", "c++", "c#",
  "golang", "rust", "php", "rails", "express", "fastapi", "tensorflow",
  "pytorch", "spark", "kafka", "jenkins", "terraform", "nextjs", "nestjs",
]

TARGETS = [
  {
    "url": "https://internshala.com/jobs/fresher-jobs",
    "wait": ".internship_meta",
    "sel": {
      "card": ".individual_internship",
      "title": ".job-internship-name",
      "comp": ".company_name",
      "link": "a.view_detail_button",
      "desc": ".job_description_content",
    },
  },
  {
    "url": "https://fresherworld.com/jobs",
    "wait": ".jobsearch-result",
    "sel": {
      "card": ".jobsearch-result",
      "title": "h2.title a",
      "comp": ".company-name",
      "link": "h2.title a",
      "desc": ".jobsearch-desc",
    },
  },
]

def mk_id(s):
    return hashlib.md5(s.encode("utf-8")).hexdigest()[:16]

def parse_tags(txt):
    low = txt.lower()
    found = []
    for sk in SKILLS:
        if re.search(r'\b' + re.escape(sk) + r'\b', low):
            found.append(sk)
    return found

def mk_drv():
    opts = Options()
    opts.add_argument("--headless=new")
    opts.add_argument("--no-sandbox")
    opts.add_argument("--disable-dev-shm-usage")
    opts.add_argument("--disable-gpu")
    opts.add_argument("--window-size=1280,800")
    opts.add_argument("--user-agent=Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120 Safari/537.36")
    return webdriver.Chrome(options=opts)

def fetch_html(drv, url, wait_sel):
    drv.get(url)
    try:
        WebDriverWait(drv, 12).until(
            EC.presence_of_element_located((By.CSS_SELECTOR, wait_sel))
        )
    except:
        pass # proceed even if wait times out
    time.sleep(2)
    return drv.page_source

def parse_jobs(html, sel, base_url):
    soup = BeautifulSoup(html, "html.parser")
    rows = []
    cards = soup.select(sel["card"])
    for el in cards:
        title_el = el.select_one(sel["title"])
        comp_el = el.select_one(sel["comp"])
        link_el = el.select_one(sel["link"])
        desc_el = el.select_one(sel["desc"])
        
        title = title_el.get_text(strip=True) if title_el else ""
        comp = comp_el.get_text(strip=True) if comp_el else ""
        desc = desc_el.get_text(strip=True) if desc_el else ""
        
        href = link_el.get("href") if link_el else ""
        if href and not href.startswith("http"):
            href = urljoin(base_url, href)
            
        if title and comp and href:
            rows.append({
                "title": title,
                "comp": comp,
                "url": href,
                "desc": desc
            })
    return rows

def save_jobs(rows):
    db_url = os.getenv("DATABASE_URL")
    if not db_url:
        print("No DATABASE_URL found in environment variables.")
        return 0
    
    saved = 0
    try:
        conn = psycopg2.connect(db_url)
        cur = conn.cursor()
        for r in rows:
            job_id = mk_id(r["title"] + r["comp"])
            tags = parse_tags(r["title"] + " " + r["desc"])
            try:
                cur.execute(
                    """
                    INSERT INTO jobs (id, title, comp, url, tags)
                    VALUES (%s, %s, %s, %s, %s)
                    ON CONFLICT DO NOTHING
                    """,
                    (job_id, r["title"], r["comp"], r["url"], tags)
                )
                if cur.rowcount > 0:
                    saved += 1
            except Exception as e:
                print(f"Insert error for {job_id}: {e}")
                
        conn.commit()
    except Exception as e:
        print(f"DB Connection/Execution Error: {e}")
    finally:
        if 'cur' in locals(): cur.close()
        if 'conn' in locals(): conn.close()
    return saved

def main():
    drv = mk_drv()
    total = 0
    try:
        for t in TARGETS:
            try:
                print(f"scraping {t['url']}")
                html = fetch_html(drv, t["url"], t["sel"]["card"])
                rows = parse_jobs(html, t["sel"], t["url"])
                print(f"parsed {len(rows)} from {t['url']}")
                n = save_jobs(rows)
                print(f"saved {n} new rows")
                total += n
            except Exception as e:
                print(f"target err {t['url']} {e}")
    finally:
        drv.quit()
    
    # Prefix total saved output so we can parse it predictably from stdout in Node
    print(f"__TOTAL_SAVED__={total}")

if __name__ == "__main__":
    main()