from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def exercise(page):
    assert "1927" in page.inner_text("#edition")
    assert "Preservica" in page.locator("#listen").get_attribute("href")
    page.click("#rightDisc")
    assert "other disc" in page.inner_text("#result")
    assert "Labelle" in page.inner_text("#twoSides")
    assert page.locator("#twist a").first.get_attribute("href").endswith("3354195")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.click("#nextPair")
    assert page.is_hidden("#twist")
    page.click("#rightDisc")
    assert "You found it" in page.inner_text("#result")
    page.click("#nextPair")
    page.click("#uncover")
    assert "Maple Leaf" in page.inner_text("#result")
    page.click("#share")
    page.reload()
    page.wait_for_selector("#twist")
    assert "1927" in page.inner_text("#result")
    page.fill("#q", "zznomatch")
    page.click("#rightDisc")
    assert page.input_value("#pick") == "1007654820"
    assert "1007654820" in page.get_attribute("#listen","href")
    assert page.input_value("#q") == "O Canada"
    page.fill("#q", "alouette")
    assert "alouette" in page.inner_text("#song").lower()
    first = page.input_value("#pick")
    page.click("#shuffle")
    assert page.input_value("#pick") != first
    page.fill("#q", "zznomatch")
    assert not page.is_visible("#turntable")
    page.click("#clear")
    page.select_option("#rpm", "45")
    assert "253.8 Hz" in page.inner_text("#pitch")
    page.click("#spin")
    page.click("#deckStop")
    page.click("#share")
    page.reload()
    page.wait_for_selector("#work")
    assert page.input_value("#rpm") == "45"


def main():
    with ThreadingHTTPServer(
        ("127.0.0.1", 0), partial(Quiet, directory=root / "dist")
    ) as server, sync_playwright() as p:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = p.chromium.launch()
        for width in [1280, 360]:
            page = browser.new_page(viewport={"width": width, "height": 900})
            errors = []
            foreign = []
            page.on("pageerror", lambda e: errors.append(str(e)))

            def route(req):
                if req.request.url.startswith("http://127.0.0.1:"):
                    req.continue_()
                else:
                    foreign.append(req.request.url)
                    req.abort()

            page.route("**/*", route)
            page.goto(f"http://127.0.0.1:{server.server_port}/")
            page.wait_for_selector("#work", timeout=10000)
            assert page.locator("#sources a").count() > 0
            page.screenshot(path=root / f"browser-checks/{width}.png", full_page=True)
            exercise(page)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            assert not errors and not foreign, (errors, foreign)
            page.close()
        browser.close()
        server.shutdown()


if __name__ == "__main__":
    main()
