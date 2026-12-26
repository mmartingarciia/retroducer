#pragma once

#include <cstdint>

/** Counts the encoder's turns from its two pins. Bounces go back and forth and cancel out. */
class Quadrature {
public:
    /** Positions are where the wheel clicks into place: 2 or 4 changes, depending on the encoder. */
    explicit Quadrature(uint8_t changesPerPosition) : changesPerPosition(changesPerPosition) {}

    /** Returns +1 or -1 when it reaches the next position, 0 otherwise. */
    int8_t update(bool a, bool b) {
        // Rows: previous state. Columns: new state. 0 also covers impossible jumps.
        static constexpr int8_t STEP[4][4] = {{0, -1, 1, 0}, {1, 0, 0, -1}, {-1, 0, 0, 1}, {0, 1, -1, 0}};
        const uint8_t state = (a << 1) | b;
        changes += STEP[previous][state];
        previous = state;
        if (changes >= changesPerPosition) {
            changes = 0;
            return 1;
        }
        if (changes <= -changesPerPosition) {
            changes = 0;
            return -1;
        }
        return 0;
    }

private:
    const int8_t changesPerPosition;
    int8_t changes = 0;
    uint8_t previous = 0b11;  // both pins rest high
};
