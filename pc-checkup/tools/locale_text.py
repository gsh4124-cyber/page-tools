"""Replace whole text nodes the historical generator left in English or half-translated."""
from html import escape, unescape
from pathlib import Path
import re

RULES = []
for block in re.split(r'\n\s*\n', Path(__file__).with_name('locale_text.txt').read_text(encoding='utf-8')):
    lines = [line for line in block.splitlines() if line.strip() and not line.startswith('#')]
    if lines:
        RULES.append((re.compile(lines[0]), dict(line.split(' = ', 1) for line in lines[1:])))
# Scripts, styles and language pickers are never translated here.
SKIP = re.compile(r'(<(?:script|style|select)\b[\s\S]*?</(?:script|style|select)>)', re.I)


def localize_text(html, lang):
    def node(match):
        raw = match[1]
        text = ' '.join(unescape(raw).split())
        for pattern, values in RULES:
            found = pattern.fullmatch(text) if lang in values else None
            if found:
                value = values[lang].replace(r'\1', (found[1] or '') if pattern.groups else '')
                lead, tail = raw[:len(raw) - len(raw.lstrip())], raw[len(raw.rstrip()):]
                return '>' + lead + escape(value, quote=False) + tail
        return match[0]

    return ''.join(part if index % 2 else re.sub(r'>([^<>]+)(?=<)', node, part)
                   for index, part in enumerate(SKIP.split(html)))
