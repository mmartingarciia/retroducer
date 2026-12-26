#include <Gestures.h>
#include <Quadrature.h>
#include <unity.h>

#include <vector>

void setUp() {}
void tearDown() {}

/** Moves the clock one millisecond at a time and keeps the gestures that come out. */
struct Finger {
    Gestures gestures;
    std::vector<Gesture> seen;
    uint32_t now = 0;

    void keep(bool pressed, uint32_t ms) {
        for (uint32_t end = now + ms; now != end; now++) {
            const Gesture gesture = gestures.update(pressed, now);
            if (gesture != Gesture::None) seen.push_back(gesture);
        }
    }
    void click() {
        keep(true, 80);
        keep(false, 120);
    }
    void expect(std::vector<Gesture> expected) {
        TEST_ASSERT_EQUAL(expected.size(), seen.size());
        for (size_t i = 0; i < seen.size(); i++) {
            TEST_ASSERT_EQUAL(static_cast<int>(expected[i]), static_cast<int>(seen[i]));
        }
    }
};

void counts_one_two_and_three_clicks() {
    Finger finger;
    finger.click();
    finger.expect({});  // still waiting for another one
    finger.keep(false, 500);
    finger.click();
    finger.click();
    finger.keep(false, 500);
    finger.click();
    finger.click();
    finger.click();
    finger.expect({Gesture::Click, Gesture::DoubleClick, Gesture::TripleClick});
}

void in_lists_every_click_is_immediate() {
    Finger finger;
    finger.gestures.setMaxClicks(1);
    finger.click();
    finger.click();
    finger.expect({Gesture::Click, Gesture::Click});
}

void holding_is_not_a_click() {
    Finger finger;
    finger.keep(true, 1500);
    finger.keep(false, 500);
    finger.expect({Gesture::Hold});
}

void holding_longer_gives_both() {
    Finger finger;
    finger.keep(true, 5000);
    finger.keep(false, 500);
    finger.expect({Gesture::Hold, Gesture::LongHold});
}

void the_press_that_turned_it_on_does_nothing() {
    Finger finger;
    finger.gestures.ignorePress();
    finger.keep(true, 5000);
    finger.keep(false, 500);
    finger.expect({});
    finger.click();
    finger.keep(false, 500);
    finger.expect({Gesture::Click});
}

void ignores_bounces() {
    Finger finger;
    for (int i = 0; i < 5; i++) {
        finger.keep(true, 3);
        finger.keep(false, 3);
    }
    finger.keep(true, 80);
    for (int i = 0; i < 5; i++) {
        finger.keep(false, 3);
        finger.keep(true, 3);
    }
    finger.keep(false, 500);
    finger.expect({Gesture::Click});
}

void survives_the_clock_starting_over() {
    Finger finger;
    finger.now = UINT32_MAX - 50;
    finger.click();
    finger.keep(false, 500);
    finger.expect({Gesture::Click});
}

static int turn(Quadrature& quadrature, std::vector<int> states) {
    int total = 0;
    for (int state : states) total += quadrature.update(state & 2, state & 1);
    return total;
}

void turns_both_ways() {
    Quadrature quadrature(2);
    TEST_ASSERT_EQUAL(2, turn(quadrature, {0b01, 0b00, 0b10, 0b11}));
    TEST_ASSERT_EQUAL(-2, turn(quadrature, {0b10, 0b00, 0b01, 0b11}));
}

void a_bounce_does_not_turn() {
    Quadrature quadrature(2);
    TEST_ASSERT_EQUAL(0, turn(quadrature, {0b01, 0b11, 0b01, 0b11, 0b01, 0b11}));
}

int main() {
    UNITY_BEGIN();
    RUN_TEST(counts_one_two_and_three_clicks);
    RUN_TEST(in_lists_every_click_is_immediate);
    RUN_TEST(holding_is_not_a_click);
    RUN_TEST(holding_longer_gives_both);
    RUN_TEST(the_press_that_turned_it_on_does_nothing);
    RUN_TEST(ignores_bounces);
    RUN_TEST(survives_the_clock_starting_over);
    RUN_TEST(turns_both_ways);
    RUN_TEST(a_bounce_does_not_turn);
    return UNITY_END();
}
