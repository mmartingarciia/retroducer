#include "Display.h"

#include <Arduino.h>

#include "Pins.h"

namespace {
constexpr uint32_t SLEEP_AFTER_MS = 15000;
constexpr uint8_t BRIGHTNESS = 160;  // of 255
// With the USB on the left, as in the case. If it is upside down, it is 1
constexpr uint8_t ROTATION = 3;
}  // namespace

class Display::Panel : public lgfx::LGFX_Device {
public:
    Panel() {
        auto busConfig = bus.config();
        busConfig.spi_host = SPI3_HOST;  // the card uses the other one, SPI2
        busConfig.freq_write = 40000000;
        busConfig.spi_3wire = true;
        busConfig.pin_sclk = Pins::SCREEN_SCK;
        busConfig.pin_mosi = Pins::SCREEN_MOSI;
        busConfig.pin_miso = -1;
        busConfig.pin_dc = Pins::SCREEN_DC;
        bus.config(busConfig);
        panel.setBus(&bus);

        auto panelConfig = panel.config();
        panelConfig.pin_cs = Pins::SCREEN_CS;
        panelConfig.pin_rst = Pins::SCREEN_RESET;
        panelConfig.panel_width = Painter::HEIGHT;
        panelConfig.panel_height = Painter::WIDTH;
        panelConfig.offset_x = 52;
        panelConfig.offset_y = 40;
        panelConfig.invert = true;
        panelConfig.readable = false;
        panelConfig.bus_shared = false;
        panel.config(panelConfig);

        auto lightConfig = light.config();
        lightConfig.pin_bl = Pins::SCREEN_LIGHT;
        light.config(lightConfig);
        panel.setLight(&light);
        setPanel(&panel);
    }

private:
    lgfx::Bus_SPI bus;
    lgfx::Panel_ST7789 panel;
    lgfx::Light_PWM light;
};

Display::Display() : panel(new Panel()), painter(*panel) {}
Display::~Display() = default;

bool Display::begin() {
    if (!panel->init() || !painter.begin()) return false;
    panel->setRotation(ROTATION);
    panel->setBrightness(0);
    on = true;
    touchedAt = millis();
    return true;
}

void Display::wake() {
    touchedAt = millis();
    if (on) return;
    panel->wakeup();
    painter.repaint();
    on = true;
}

bool Display::update(bool canSleep) {
    if (!on) return false;
    painter.paint(millis());
    // The light waits for the image, so the old one is never seen
    if (!isLit && painter.isDone()) {
        panel->setBrightness(BRIGHTNESS);
        isLit = true;
    }
    if (!canSleep) touchedAt = millis();
    if (millis() - touchedAt < SLEEP_AFTER_MS) return false;
    turnOff();
    return true;
}

void Display::turnOff() {
    panel->setBrightness(0);
    panel->sleep();
    on = isLit = false;
}
