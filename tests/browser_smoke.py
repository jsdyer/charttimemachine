"""Exercise the published interface at phone and desktop sizes."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os, threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def exercise(page, url):
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.add_init_script(
        "Object.defineProperty(navigator,'globalPrivacyControl',{get:()=>true})"
    )
    page.route("**/chartwatch/data/artists.json",lambda route: route.fulfill(json={"weeks":[
        {"start":"2026-12-07","end":"2026-12-13","rows":[{"title":"Corey Hart"}]}]}))
    page.goto(url, wait_until="domcontentloaded", timeout=90000)
    page.locator("#work").wait_for(timeout=45000)
    assert page.title() and page.locator("link[rel=canonical]").count() == 1
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert page.locator("#back-name").inner_text() == "George Harrison"
    assert "1988" not in page.inner_text("#comeback")
    picks = page.locator("#back-picks").bounding_box()
    # Leave room for the public search bar. Shared notices and facts follow the game.
    assert picks["y"] + picks["height"] <= 660
    assert page.evaluate("""() => ['[data-coolcode-commitments]', '[data-coolcode-header]']
        .every(selector => document.querySelector('#comeback').compareDocumentPosition(
            document.querySelector(selector)) & Node.DOCUMENT_POSITION_FOLLOWING)""")
    page.locator("#back-picks button").first.press("Enter")
    assert "You picked 7 years" in page.inner_text("#back-result")
    assert "17 years to the day" in page.inner_text("#back-result")
    assert "6,209 days" in page.inner_text("#back-bars")
    assert page.url.endswith("#comeback=harrison&view=answer")
    page.reload(wait_until="domcontentloaded")
    page.locator("#back-answer").wait_for()
    assert "You picked" not in page.inner_text("#back-result")
    assert "IdNumber=768" in page.locator("#back-records a").last.get_attribute("href")
    page.locator("#back-bars a").first.click()
    page.wait_for_function("document.querySelector('#back-name').textContent === 'Cher'")
    assert "Annual list" in page.inner_text("#back-records")
    page.select_option("#back-select", label="George Harrison")
    page.locator("#back-picks button").nth(1).click()
    assert "Correct!" in page.inner_text("#back-result")
    page.click("#back-compare")
    assert page.url.endswith("#date=1971-01-16&other=1988-01-16")
    assert page.locator("#deck h2").all_text_contents() == ["Isn't It a Pity", "Got My Mind Set on You"]
    page.go_back()
    page.locator("#back-again").click()
    assert page.url.endswith("#comeback=harrison&view=play")
    page.click("#back-next")
    assert page.inner_text("#back-name") != "George Harrison"
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    page.click("#titles-open")
    page.wait_for_url("**/#titles=1985-08-24&week=9")
    ranks = page.locator("#titles .tw-rank")
    assert ranks.all_text_contents() == ["#1", "#19", "#2"]
    page.click("#titles-first")
    assert ranks.all_text_contents() == ["#68", "#98", "#43"]
    page.focus("#titles-week")
    page.keyboard.press("ArrowRight")
    assert ranks.all_text_contents() == ["#49", "#90", "#36"]
    page.click("#titles-last")
    assert "Air Supply" in page.inner_text("#titles")
    assert "week=13" in page.url
    page.reload(wait_until="domcontentloaded")
    page.locator("#titles-twist").wait_for()
    assert ranks.all_text_contents() == ["#4", "#1", "#1"]
    page.click("#titles-proof summary")
    assert page.locator("#titles-table a").count() == 39
    assert "IdNumber=340" in page.locator("#titles-tracks a").first.get_attribute("href")
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    page.click("#titles-cherish")
    assert "Madonna" in page.inner_text("#titles")
    assert page.locator("#titles-week").is_hidden()
    page.click("#titles-next")
    assert ranks.count() == 2
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    page.select_option("#titles-pick", label="Honey")
    assert "Mariah Carey" in page.inner_text("#titles")
    page.click("#titles-feature")
    page.click("#titles-pair")
    assert page.input_value("#date") == "1985-08-24"
    assert page.input_value("#other") == "1994-02-21"
    page.fill("#date", "1985-07-15")
    page.fill("#other", "1964-06-22")
    assert "Corey Hart" in page.inner_text(
        "#deck"
    ) and "Chapel of Love" in page.inner_text("#deck")
    assert page.locator('a[href*="IdNumber=506"]').count() >= 1
    page.locator(".listening summary").first.click()
    from urllib.parse import parse_qs, urlsplit
    page.wait_for_selector('.follow a[href*="chartwatch/"]')
    links = page.locator(".follow a").evaluate_all("links=>links.map(a=>a.href)")
    assert len(links)==3 and sum('chartwatch' in x for x in links)==1
    assert all('1985' not in url and '1964' not in url for url in links)
    assert 'artist=Corey+Hart' in links[0] and 'credit=Corey+Hart' in links[1]
    assert 'artist=The+Dixie+Cups' in links[2]
    song = urlsplit(page.locator(".listening a").first.get_attribute("href"))
    assert song.hostname=="www.last.fm" and song.path=="/search/tracks"
    assert "Corey Hart" in parse_qs(song.query)["q"][0]
    with page.expect_download() as save:
        page.click("#card")
    assert save.value.suggested_filename == "canada-1985-07-13-1964-06-22.png"
    page.fill("#find", "celine dion")
    assert page.locator("#hits button").count() > 0
    page.click("#share")
    assert "1985-07-13" in page.url and "1985-07-15" not in page.url
    page.reload(wait_until="domcontentloaded", timeout=90000)
    page.locator("#work").wait_for()
    assert "Chapel of Love" in page.inner_text("#deck")
    assert page.input_value("#birth") == ""
    page.fill("#birth", "1985-07-15")
    assert page.locator("#strip .outside").count() == 2
    choices = page.locator("#strip input")
    choices.nth(1).check()
    choices.nth(2).check()
    assert choices.first.is_disabled()
    page.click("#pair")
    assert "Phil Collins" in page.inner_text("#deck") and "Rod Stewart" in page.inner_text("#deck")
    with page.expect_download() as save:
        page.click("#card")
    assert save.value.suggested_filename == "canada-1990-07-14-1995-07-10.png"
    page.click("#share")
    assert urlsplit(page.url).fragment == "date=1990-07-14&other=1995-07-10"
    assert page.input_value("#birth") == "1985-07-15"
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    page.fill("#date", "2001-01-01")
    page.locator("#date").blur()
    assert page.locator("#share").is_disabled()
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    # The dated handover opens a pair. A second link in this tab must update it.
    page.goto(url.split("#")[0] + "rpm/bryan-adams/", timeout=90000)
    page.locator("#needle").fill("Rod Stewart")
    assert page.locator(".entry:visible").count() == 1
    page.locator(".entry:visible summary").click()
    assert page.locator(".entry:visible .dates li").count() == 5
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    page.locator(".sleeve > a").click()
    page.locator("#work").wait_for(timeout=45000)
    assert page.input_value("#date") == "1994-01-10"
    assert page.input_value("#other") == "1994-01-17"
    page.evaluate("location.hash='date=1998-06-15&other=1998-06-22'")
    page.wait_for_function("document.querySelector('#date').value==='1998-06-15'")
    assert page.locator("#deck h2").all_text_contents() == ["The Way", "Torn"]
    page.click("#anthem-quiz")
    page.wait_for_selector("#duet")
    assert "1916" in page.inner_text("#leftDisc")
    assert "1919" in page.inner_text("#rightDisc")
    page.click("#uncover")
    assert "Calixa Lavallée" in page.inner_text("#twoSides")
    assert "J. B. Labelle" in page.inner_text("#twoSides")
    assert page.get_attribute("#parent-tool","href") == "/charttimemachine/"
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert not errors, errors


if __name__ == "__main__":
    live = os.environ.get("LIVE_URL")
    server = ThreadingHTTPServer(
        ("127.0.0.1", 0),
        partial(SimpleHTTPRequestHandler, directory=str(ROOT / "dist")),
    )
    threading.Thread(target=server.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        proxy = (
            {"server": os.environ["HTTPS_PROXY"]}
            if live and "HTTPS_PROXY" in os.environ
            else None
        )
        browser = p.chromium.launch(proxy=proxy, executable_path=os.getenv("CHROME_BIN"), timeout=120000)
        for width in (1280, 320):
            page = browser.new_page(
                viewport=dict(width=width, height=880),
                ignore_https_errors=bool(live and proxy),
            )
            page.set_default_timeout(90000)
            exercise(page, live or f"http://127.0.0.1:{server.server_port}/")
            print("Passed", width, flush=True)
            page.close()
        browser.close()
    server.shutdown()
