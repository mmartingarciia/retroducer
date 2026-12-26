#include "Gestures.h"

Gesture Gestures::update(bool pressed, uint32_t nowMs) {
    if (pressed != lastReading) {
        lastReading = pressed;
        readingSince = nowMs;
    }
    const bool stable = nowMs - readingSince >= DEBOUNCE_MS;

    if (stable && pressed != isDown) {
        isDown = pressed;
        changedAt = nowMs;
        if (isDown) {
            heldAs = Gesture::None;
        } else if (heldAs == Gesture::None) {
            clicks++;
            if (clicks >= maxClicks) return finishClicks();
        }
        return Gesture::None;
    }

    const uint32_t elapsed = nowMs - changedAt;
    if (isDown) {
        if (heldAs == Gesture::None && elapsed >= HOLD_MS) {
            clicks = 0;
            return heldAs = Gesture::Hold;
        }
        if (heldAs == Gesture::Hold && elapsed >= LONG_HOLD_MS) return heldAs = Gesture::LongHold;
    } else if (clicks && !lastReading && elapsed >= NEXT_CLICK_MS) {
        return finishClicks();
    }
    return Gesture::None;
}

Gesture Gestures::finishClicks() {
    const uint8_t count = clicks;
    clicks = 0;
    if (count == 1) return Gesture::Click;
    return count == 2 ? Gesture::DoubleClick : Gesture::TripleClick;
}

void Gestures::ignorePress() {
    lastReading = isDown = true;
    heldAs = Gesture::LongHold;
}
