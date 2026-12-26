#include "Painter.h"

#include <algorithm>

#include "Fonts.h"

namespace {
// The webapp's palette
constexpr uint32_t CREAM = 0xF6E4B2;
constexpr uint32_t MUSTARD = 0xE2A32D;
constexpr uint32_t TERRACOTTA = 0xC24A1E;
constexpr uint32_t MAROON = 0x6B1D13;
constexpr uint32_t INK = 0x3A1710;
constexpr uint32_t MUTED = 0x756A49;
constexpr uint32_t RULE = 0xE3CD92;

constexpr int MARGIN = 12;
constexpr int INSIDE = Painter::WIDTH - 2 * MARGIN;
constexpr int LIST_TOP = 27;
constexpr int ROW = 27;
constexpr int ROW_WITH_DETAIL = 36;
constexpr int TEXT_ABOVE = 24;  // how far a text can go from its baseline
constexpr int TEXT_BELOW = 9;

constexpr uint32_t FRAME_MS = 40;
constexpr uint32_t WAIT_MS = 1500;  // before moving and at the end
constexpr uint32_t MS_PER_PIXEL = 30;

std::string clock(uint32_t seconds) {
    const std::string rest = std::to_string(seconds % 60);
    return std::to_string(seconds / 60) + (rest.size() < 2 ? ":0" : ":") + rest;
}

/** The text that moves: when it changes, it starts again from its beginning. */
std::string movingPart(const View& view) {
    if (view.kind == View::Kind::Playing) return view.title;
    return view.selected < view.rows.size() ? view.heading + view.rows[view.selected].text : "";
}

int offsetAt(uint32_t elapsed, int hidden) {
    const uint32_t moving = hidden * MS_PER_PIXEL;
    elapsed %= WAIT_MS + moving + WAIT_MS;
    if (elapsed < WAIT_MS) return 0;
    return std::min<int>((elapsed - WAIT_MS) / MS_PER_PIXEL, hidden);
}
}  // namespace

bool Painter::Font::load(const uint8_t* data) {
    source.set(data, UINT32_MAX);
    return letters.loadFont(&source);
}

bool Painter::begin() {
    strip.setColorDepth(16);
    return strip.createSprite(WIDTH, STRIP_HEIGHT) && title.load(Fonts::TITLE) && heading.load(Fonts::HEADING) &&
           regular.load(Fonts::TEXT) && small.load(Fonts::SMALL);
}

void Painter::show(const View& view) {
    if (view == (hasNext ? next : shown)) return;
    next = view;
    hasNext = true;
}

void Painter::repaint() {
    if (hasNext) return;
    next = shown;
    hasNext = true;
}

void Painter::paint(uint32_t nowMs) {
    if (!strips) {
        // A new view waits for the previous one to be complete, so they never mix
        if (hasNext) {
            if (movingPart(next) != movingPart(shown)) mustRestart = true;
            shown = std::move(next);
            hasNext = false;
            strips = ALL_STRIPS;
            movingStrips = 0;
        } else if (movingStrips && nowMs - frameAt >= FRAME_MS) {
            strips = movingStrips;
        } else {
            return;
        }
        frameAt = nowMs;
        if (mustRestart) movingSince = nowMs;
        mustRestart = false;
    }

    int index = 0;
    while (!(strips & (1 << index))) index++;
    strips &= ~(1 << index);
    stripTop = index * STRIP_HEIGHT;

    strip.clearClipRect();
    strip.fillScreen(lgfx::color888(CREAM >> 16, CREAM >> 8 & 0xFF, CREAM & 0xFF));
    switch (shown.kind) {
        case View::Kind::List: drawList(); break;
        case View::Kind::Playing: drawPlaying(); break;
        case View::Kind::Message: drawMessage(); break;
    }
    if (!shown.notice.empty()) drawNotice();
    strip.pushSprite(&target, 0, stripTop);
}

void Painter::drawList() {
    text(heading, shown.heading, {MARGIN, INSIDE}, 19, MAROON);
    if (shown.battery >= 0) drawBattery();
    if (shown.rows.empty()) {
        text(regular, shown.hint, {MARGIN, INSIDE}, 82, MUTED, Align::Center);
        return;
    }
    const bool hasDetail = !shown.rows[0].detail.empty();
    const int height = hasDetail ? ROW_WITH_DETAIL : ROW;
    const bool hasBar = shown.total > shown.rows.size();
    const Area area{MARGIN, INSIDE - (hasBar ? 4 : 0)};

    for (size_t i = 0; i < shown.rows.size(); i++) {
        const View::Row& row = shown.rows[i];
        const int top = LIST_TOP + i * height;
        const bool isSelected = i == shown.selected;
        if (isSelected) rectangle(0, top, WIDTH, height, MAROON);
        const int baseline = top + (hasDetail ? 17 : 20);
        if (isSelected) movingText(regular, row.text, area, baseline, CREAM);
        else text(regular, row.text, area, baseline, INK);
        if (hasDetail) text(small, row.detail, area, top + 31, isSelected ? MUSTARD : MUTED);
    }
    if (!hasBar) return;
    const int whole = HEIGHT - LIST_TOP;
    const int size = std::max<int>(whole * shown.rows.size() / shown.total, 10);
    const int top = (whole - size) * shown.first / (shown.total - shown.rows.size());
    rectangle(WIDTH - 5, LIST_TOP, 5, whole, RULE);
    rectangle(WIDTH - 5, LIST_TOP + top, 5, size, TERRACOTTA);
}

void Painter::drawPlaying() {
    strip.setFont(&small.letters);
    const int placeWidth = strip.textWidth(shown.place.c_str());
    text(small, shown.heading, {MARGIN, INSIDE - placeWidth - 10}, 19, MUTED);
    text(small, shown.place, {MARGIN, INSIDE}, 19, MUTED, Align::Right);
    movingText(title, shown.title, {MARGIN, INSIDE}, 53, INK);
    text(regular, shown.artist, {MARGIN, INSIDE}, 80, INK);

    if (shown.volume >= 0) {
        drawBar(98, shown.volume, 100);
        text(small, "Volumen", {MARGIN, INSIDE}, 124, INK);
        text(small, std::to_string(shown.volume), {MARGIN, INSIDE}, 124, INK, Align::Right);
        return;
    }
    drawBar(98, shown.second, shown.seconds);
    text(small, clock(shown.second), {MARGIN, INSIDE}, 124, INK);
    if (shown.seconds) text(small, clock(shown.seconds), {MARGIN, INSIDE}, 124, INK, Align::Right);
    text(small, shown.status, {MARGIN + 40, INSIDE - 80}, 124, TERRACOTTA, Align::Center);
}

void Painter::drawMessage() {
    text(heading, shown.heading, {MARGIN, INSIDE}, 19, MAROON);
    int top = LIST_TOP + 2;
    for (const View::Row& row : shown.rows) {
        text(small, row.text, {MARGIN, INSIDE}, top + 13, MUTED);
        text(regular, row.detail, {MARGIN, INSIDE}, top + 31, INK);
        top += 40;
    }
    text(small, shown.hint, {MARGIN, INSIDE}, 127, MUTED);
}

void Painter::drawNotice() {
    constexpr int HEIGHT_OF_NOTICE = 38;
    rectangle(0, HEIGHT - HEIGHT_OF_NOTICE, WIDTH, HEIGHT_OF_NOTICE, TERRACOTTA);
    text(regular, shown.notice, {8, WIDTH - 16}, HEIGHT - 13, CREAM, Align::Center);
}

void Painter::drawBattery() {
    constexpr int BARS = 4, BAR = 4, GAP = 1, TOP = 7, TALL = 13;
    constexpr int LONG = BARS * (BAR + GAP) + GAP + 4;
    const int left = WIDTH - MARGIN - LONG - 2;
    const uint32_t color = shown.battery ? MAROON : TERRACOTTA;
    rectangle(left, TOP, LONG, TALL, color, 3);
    rectangle(left + LONG, TOP + 4, 2, TALL - 8, color);
    rectangle(left + 2, TOP + 2, LONG - 4, TALL - 4, CREAM);
    for (int i = 0; i < std::min(shown.battery, BARS); i++) {
        rectangle(left + 3 + i * (BAR + GAP), TOP + 3, BAR, TALL - 6, color);
    }
}

void Painter::drawBar(int y, uint32_t part, uint32_t whole) {
    constexpr int THICKNESS = 6;
    rectangle(MARGIN, y, INSIDE, THICKNESS, RULE, THICKNESS / 2);
    const int filled = whole ? static_cast<uint64_t>(INSIDE) * std::min(part, whole) / whole : 0;
    if (filled) rectangle(MARGIN, y, std::max(filled, THICKNESS), THICKNESS, TERRACOTTA, THICKNESS / 2);
}

void Painter::rectangle(int x, int y, int width, int height, uint32_t color, int radius) {
    if (!isInStrip(y, y + height)) return;
    if (radius) strip.fillSmoothRoundRect(x, y - stripTop, width, height, radius, color);
    else strip.fillRect(x, y - stripTop, width, height, color);
}

void Painter::text(const lgfx::IFont& font, const std::string& text, Area area, int baseline, uint32_t color, Align align) {
    if (!isInStrip(baseline - TEXT_ABOVE, baseline + TEXT_BELOW)) return;
    strip.setFont(&font);
    std::string fitted = text;
    int width = strip.textWidth(fitted.c_str());
    while (width > area.width && !fitted.empty()) {
        // Removes the last letter, which can take more than one byte
        size_t end = fitted.size() - 1;
        while (end && (fitted[end] & 0xC0) == 0x80) end--;
        fitted.resize(end);
        width = strip.textWidth((fitted + "…").c_str());
    }
    if (fitted.size() < text.size()) fitted += "…";
    int x = area.x;
    if (align == Align::Center) x += (area.width - width) / 2;
    if (align == Align::Right) x += area.width - width;
    write(fitted, x, area, baseline, color);
}

void Painter::movingText(const lgfx::IFont& font, const std::string& text, Area area, int baseline, uint32_t color) {
    if (!isInStrip(baseline - TEXT_ABOVE, baseline + TEXT_BELOW)) return;
    strip.setFont(&font);
    const int hidden = strip.textWidth(text.c_str()) - area.width;
    if (hidden > 0) movingStrips |= 1 << (stripTop / STRIP_HEIGHT);
    write(text, area.x - (hidden > 0 ? offsetAt(frameAt - movingSince, hidden) : 0), area, baseline, color);
}

void Painter::write(const std::string& text, int x, Area area, int baseline, uint32_t color) {
    strip.setClipRect(area.x, 0, area.width, STRIP_HEIGHT);
    strip.setTextColor(color);
    strip.setTextDatum(lgfx::textdatum_t::baseline_left);
    strip.drawString(text.c_str(), x, baseline - stripTop);
    strip.clearClipRect();
}
