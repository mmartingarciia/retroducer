#pragma once

#define LGFX_USE_V1
#include <LovyanGFX.hpp>
#include <View.h>

#include <string>

/**
 * Draws a View on a 240 x 135 screen. The whole image would take 64 KB, so it is made in strips:
 * each paint() draws one and returns, and the wheel never has to wait for the whole screen.
 */
class Painter {
public:
    static constexpr int WIDTH = 240;
    static constexpr int HEIGHT = 135;

    explicit Painter(lgfx::LovyanGFX& target) : target(target) {}

    /** False if there is not enough memory. */
    bool begin();

    void show(const View& view);
    /** Draws the whole view again, even if it did not change. */
    void repaint();

    /** Call on every loop. */
    void paint(uint32_t nowMs);

    /** True if the last view is already on the screen, even if a long text is still moving. */
    bool isDone() const { return !hasNext && !strips; }

private:
    static constexpr int STRIPS = 5;
    static constexpr int STRIP_HEIGHT = HEIGHT / STRIPS;
    static constexpr uint8_t ALL_STRIPS = (1 << STRIPS) - 1;

    struct Area {
        int x;
        int width;
    };
    enum class Align { Left, Center, Right };

    void drawList();
    void drawPlaying();
    void drawMessage();
    void drawNotice();
    void drawBattery();
    void drawBar(int y, uint32_t part, uint32_t whole);

    void rectangle(int x, int y, int width, int height, uint32_t color, int radius = 0);
    /** Text that does not fit ends in dots, or moves until all of it has been seen. */
    void text(const lgfx::IFont& font, const std::string& text, Area area, int baseline, uint32_t color,
              Align align = Align::Left);
    void movingText(const lgfx::IFont& font, const std::string& text, Area area, int baseline, uint32_t color);
    void write(const std::string& text, int x, Area area, int baseline, uint32_t color);
    bool isInStrip(int top, int bottom) const { return bottom > stripTop && top < stripTop + STRIP_HEIGHT; }

    lgfx::LovyanGFX& target;
    lgfx::LGFX_Sprite strip;
    int stripTop = 0;

    /** A font and where it reads its letters from, which it needs for as long as it exists. */
    struct Font {
        lgfx::PointerWrapper source;
        lgfx::VLWfont letters;
        bool load(const uint8_t* data);
        operator const lgfx::IFont&() const { return letters; }
    };
    Font title, heading, regular, small;

    View next;
    View shown;
    bool hasNext = false;
    uint8_t strips = 0;        // the ones left to draw
    uint8_t movingStrips = 0;  // the ones with a text that is moving
    bool mustRestart = false;  // the moving text is a new one
    uint32_t movingSince = 0;
    uint32_t frameAt = 0;
};
