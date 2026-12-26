#include "SetupPage.h"

namespace {
constexpr char HEAD[] = R"(<!doctype html>
<html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Retroducer</title>
<style>
body{margin:0;padding:24px;background:#E2A32D;color:#3A1710;font:18px system-ui,sans-serif}
main{max-width:400px;margin:auto;padding:24px;border-radius:28px;background:#F6E4B2}
h1{margin:0 0 8px;font-size:28px}
label{display:block;margin-top:16px;font-weight:600}
input,select,button{box-sizing:border-box;width:100%;min-height:48px;margin-top:6px;padding:0 12px;
border:2px solid #3A1710;border-radius:12px;background:#fff;color:inherit;font:inherit}
button{margin-top:24px;border:0;border-radius:24px;background:#6B1D13;color:#F6E4B2;font-weight:600}
.error{color:#A33A12;font-weight:600}
</style></head><body><main><h1>Retroducer</h1>
)";
constexpr char FOOT[] = "</main></body></html>";

/** Anyone nearby can choose the name of a network, so it cannot go into the page as it is. */
std::string escape(const std::string& text) {
    std::string safe;
    for (const char c : text) {
        switch (c) {
            case '&': safe += "&amp;"; break;
            case '<': safe += "&lt;"; break;
            case '>': safe += "&gt;"; break;
            case '"': safe += "&quot;"; break;
            default: safe += c;
        }
    }
    return safe;
}
}  // namespace

std::string setupPage(const std::vector<std::string>& networks, const std::string& error) {
    std::string page = HEAD;
    page += "<p>Elegí el WiFi de tu casa para poder pasarle música.</p>";
    if (!error.empty()) page += "<p class=\"error\" role=\"alert\">" + escape(error) + "</p>";
    page += "<form method=\"post\" action=\"/wifi\"><label>Red<select name=\"network\">";
    for (const std::string& name : networks) {
        page += "<option value=\"" + escape(name) + "\">" + escape(name) + "</option>";
    }
    page += "<option value=\"\">Otra</option></select></label>"
            "<label>Nombre, si elegiste Otra<input name=\"other\" maxlength=\"32\" autocapitalize=\"none\"></label>"
            "<label>Contraseña<input name=\"password\" type=\"password\" maxlength=\"63\"></label>"
            "<button>Guardar</button></form>";
    return page + FOOT;
}

std::string setupDonePage() {
    return std::string(HEAD) +
           "<p>Listo. El aparato se está conectando: seguí en su pantalla.</p>"
           "<p>Esta red se va a apagar. Si la contraseña no era, vuelve a aparecer.</p>" + FOOT;
}
