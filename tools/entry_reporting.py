"""Include the opt-out-aware referrer counter on canonical public content."""
from pathlib import Path
from shutil import copyfile


def install_entry_reporting(dist: Path) -> None:
    source = Path(__file__).with_name("ai-entry.js")
    copyfile(source, dist / source.name)
    tag = '<script defer src="/ai-entry.js"></script>'
    for page in dist.rglob("*.html"):
        if page.name == "404.html" or page.parts[-2] in ("proofrail", "finalcheck", "refundproof"):
            continue
        html = page.read_text(encoding="utf-8")
        if ('rel="canonical"' not in html or 'content="noindex' in html
                or tag in html or "</head>" not in html):
            continue
        page.write_text(html.replace("</head>", tag + "\n</head>", 1), encoding="utf-8")
