#pragma once

#include <cstdint>

enum class Gesture { None, Click, DoubleClick, TripleClick, Hold, LongHold };

/**
 * Turns the encoder's button into gestures. Call update() often: it does not wait or read pins.
 * Holding gives Hold after a second and, if it is still pressed, LongHold after three.
 */
class Gestures {
public:
    static constexpr uint32_t DEBOUNCE_MS = 20;
    static constexpr uint32_t NEXT_CLICK_MS = 350;
    static constexpr uint32_t HOLD_MS = 1000;
    static constexpr uint32_t LONG_HOLD_MS = 3000;

    /** With 1 (lists) the click is immediate. With 3 (player) it has to wait for the next one. */
    void setMaxClicks(uint8_t max) { maxClicks = max; }

    /** The press going on now does nothing: it was the one that turned the device on. */
    void ignorePress();

    Gesture update(bool pressed, uint32_t nowMs);

private:
    Gesture finishClicks();

    uint8_t maxClicks = 3;
    uint8_t clicks = 0;
    bool lastReading = false;
    uint32_t readingSince = 0;
    bool isDown = false;
    uint32_t changedAt = 0;
    Gesture heldAs = Gesture::None;
};
