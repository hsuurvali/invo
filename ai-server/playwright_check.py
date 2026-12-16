"""Run against the Next.js preview, without sending any mail."""

import os

from playwright.sync_api import expect, sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    for width in (375, 1280):
        page = browser.new_page(viewport={"width": width, "height": 850})
        page.goto(
            os.getenv("PREVIEW_URL", "http://127.0.0.1:3000")
            + "/lahendused/ai-arveassistent"
        )
        page.get_by_role("button", name="Osaliselt tasutud").click()
        page.get_by_role("button", name="Vaata meeldetuletust").click()
        expect(
            page.get_by_text("Aitäh osalise makse eest!", exact=False)
        ).to_contain_text("840,00")
        page.get_by_role("button", name="Tasutud", exact=True).click()
        expect(page.get_by_role("status").filter(has_text="peatatud")).to_be_visible()
        expect(page.get_by_role("button", name="Vaata meeldetuletust")).to_have_count(0)
        page.close()
    browser.close()
