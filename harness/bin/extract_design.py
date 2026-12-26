#!/usr/bin/env python3
# Extract the visible text of a saved HTML design page for agents.
# Drops <script>, <style>, <meta>, <link> and <noscript>; keeps text and
# headings/paragraph breaks. Run with -I so no local module can shadow stdlib.
import html.parser
import re
import sys

SKIP = {"script", "style", "meta", "link", "noscript", "head", "svg"}
VOID = {"meta", "link", "br", "img", "input", "hr"}
BREAK = {"p", "div", "section", "article", "li", "h1", "h2", "h3", "h4", "h5", "h6", "tr", "br", "header", "footer", "nav", "main", "ul", "ol", "table"}


class Extractor(html.parser.HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.out = []
        self.skip_depth = 0
        self.heading = None

    def handle_starttag(self, tag, attrs):
        # Void elements (meta, link) have no end tag; counting them would
        # leave skip_depth stuck above zero and drop the rest of the page.
        if tag in SKIP and tag not in VOID:
            self.skip_depth += 1
        if tag in BREAK:
            self.out.append("\n")
        if re.fullmatch(r"h[1-6]", tag):
            self.heading = int(tag[1])
            self.out.append("\n" + "#" * self.heading + " ")

    def handle_endtag(self, tag):
        if tag in SKIP and self.skip_depth:
            self.skip_depth -= 1
        if re.fullmatch(r"h[1-6]", tag):
            self.heading = None
            self.out.append("\n")

    def handle_data(self, data):
        if self.skip_depth:
            return
        text = re.sub(r"\s+", " ", data)
        if text.strip():
            self.out.append(text)


def main(src, dst):
    parser = Extractor()
    with open(src, encoding="utf-8") as fh:
        parser.feed(fh.read())
    text = "".join(parser.out)
    text = re.sub(r"[ \t]+\n", "\n", text)
    text = re.sub(r"\n{3,}", "\n\n", text).strip() + "\n"
    with open(dst, "w", encoding="utf-8") as fh:
        fh.write("# Arc design reference (text extract of getdesign.md/arc/design-md)\n\n")
        fh.write(text)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
