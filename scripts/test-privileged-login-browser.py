"""Private routes on the real portal, with isolated Auth and OTP responses."""
import functools
import shutil
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


class PortalHandler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path in ("/auth/admin-login", "/auth/superreseller-login"):
            self.path = "/index.html"
        return super().do_GET()

    def log_message(self, *_):
        pass


uid = "00000000-0000-0000-0000-000000000001"
server = ThreadingHTTPServer(
    ("127.0.0.1", 0),
    functools.partial(PortalHandler, directory=Path(__file__).resolve().parents[1]),
)
threading.Thread(target=server.serve_forever, daemon=True).start()
root = f"http://127.0.0.1:{server.server_port}"
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=shutil.which("chromium"), args=["--no-sandbox"])
        for panel, title, width in (
            ("admin", "Panel Admin", 1366),
            ("superreseller", "Panel Súper Reseller", 390),
        ):
            context = browser.new_context(viewport={"width": width, "height": 844})
            context.add_init_script("""
                window.turnstile = {
                  render(_, options) { this.onSolved = options.callback; this.onSolved('local-captcha'); return 1 },
                  reset() { queueMicrotask(() => this.onSolved('local-captcha')) },
                  getResponse() { return 'local-captcha' },
                  isExpired() { return false },
                };
            """)
            otp_calls, auth_calls = [], []
            fail_next_issue = False

            def intercept(route):
                request = route.request
                if request.url.startswith(root + "/"):
                    route.continue_()
                    return
                if "supabase.co/" not in request.url:
                    route.abort()
                    return
                if "/auth/v1/" in request.url:
                    action = request.url.split("/auth/v1/")[-1]
                    auth_calls.append(action)
                    if action == "token?grant_type=password":
                        assert request.post_data_json["gotrue_meta_security"]["captcha_token"] == "local-captcha"
                        route.fulfill(json={"access_token": "session-only", "refresh_token": "refresh-only"})
                    elif action == "user":
                        route.fulfill(json={"id": uid, "email": "tester@example.test"})
                    else:
                        route.fulfill(json={})
                elif "/functions/v1/cc-privileged-email" in request.url:
                    assert request.headers["authorization"] == "Bearer session-only"
                    data = request.post_data_json
                    assert data["panel"] == panel
                    otp_calls.append(data)
                    if data["action"] == "issue":
                        if fail_next_issue:
                            route.fulfill(status=503, json={"error": "Local delivery error"})
                        else:
                            route.fulfill(json={"sent": True, "challenge": "local-challenge", "resendAfterSeconds": 60})
                    else:
                        assert data["challenge"] == "local-challenge"
                        route.fulfill(json={"verified": data["code"] == "123456"})
                elif "/rest/v1/cc_admins?" in request.url:
                    route.fulfill(json=[{"user_id": uid}] if panel == "admin" else [])
                else:
                    route.fulfill(json=[])

            context.route("**/*", intercept)
            page = context.new_page()
            page.goto(root + "/auth/" + panel + "-login")
            expect(page.get_by_role("heading", name=title)).to_be_visible()
            expect(page.locator(".cc-private-brand img")).to_be_visible()
            expect(page.get_by_role("button", name="Crear cuenta nueva")).to_be_hidden()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            assert page.locator("meta[name=robots]").get_attribute("content") == "noindex, nofollow"

            def sign_in():
                page.locator("#cc-real-email").fill("tester@example.test")
                page.locator("#cc-real-pass").fill("fixture-password")
                page.get_by_role("button", name="Continuar", exact=True).click()

            page.get_by_role("button", name="Mostrar", exact=True).click()
            assert page.locator("#cc-real-pass").get_attribute("type") == "text"
            page.get_by_role("button", name="Ocultar", exact=True).click()

            fail_next_issue = True
            sign_in()
            expect(page.locator("#cc-real-status")).to_contain_text("no está disponible")
            assert not page.evaluate("Boolean(window.CC_V53_SESSION)")
            assert page.evaluate("localStorage.getItem('cc_v192_refresh_token')") is None
            fail_next_issue = False
            sign_in()
            dialog = page.get_by_role("dialog", name="Verifica tu ingreso")
            expect(dialog).to_be_visible()
            dialog.get_by_role("button", name="Cancelar verificación").click()
            expect(dialog).to_be_hidden()
            expect(page.locator("#cc-real-status")).to_contain_text("Verificación cancelada")
            assert not page.evaluate("Boolean(window.CC_V53_SESSION)")
            assert page.evaluate("localStorage.getItem('cc_v192_refresh_token')") is None
            sign_in()
            expect(dialog).to_be_visible()

            field = dialog.get_by_label("Código de verificación")
            field.fill("000000")
            dialog.get_by_role("button", name="Verificar", exact=True).click()
            expect(dialog.get_by_role("status")).to_contain_text("no es válido")
            expect(dialog.get_by_role("button", name="Reenviar en", exact=False)).to_be_disabled()

            field.fill("123456")
            dialog.get_by_role("button", name="Verificar", exact=True).click()
            expect(dialog).to_be_hidden()
            page.wait_for_function("window.CC_V53_SESSION?.jwt === 'session-only' && location.pathname === '/'")
            assert page.evaluate("localStorage.getItem('cc_v192_refresh_token')") == "refresh-only"
            assert page.evaluate("window.CC_V53_SESSION.isAdmin") is (panel == "admin")
            assert [call["action"] for call in otp_calls] == ["issue", "issue", "issue", "verify", "verify"]
            assert auth_calls.count("user") == 1
            assert auth_calls.count("logout?scope=local") == 2
            context.close()
        browser.close()
finally:
    server.shutdown()
    server.server_close()

print("PASS Admin 1366px and SuperReseller 390px. Portal waits for server OTP and handles invalid codes and delivery failure.")
