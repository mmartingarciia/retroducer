#include <Battery.h>
#include <unity.h>

#include <initializer_list>

void setUp() {}
void tearDown() {}

static void add(Battery& battery, int millivolts, int times = 100) {
    while (times--) battery.add(millivolts);
}

void goes_down_step_by_step() {
    Battery battery;
    TEST_ASSERT_EQUAL(Battery::UNKNOWN, battery.level());
    TEST_ASSERT_FALSE(battery.isLow());
    int expected = 4;
    for (const int millivolts : {4100, 3800, 3700, 3550, 3420}) {
        add(battery, millivolts);
        TEST_ASSERT_EQUAL(expected--, battery.level());
    }
    TEST_ASSERT_TRUE(battery.isLow());
    TEST_ASSERT_FALSE(battery.isEmpty());
}

void a_moment_of_effort_does_not_count() {
    Battery battery;
    add(battery, 3800);
    battery.add(3300);
    TEST_ASSERT_FALSE(battery.isEmpty());
    add(battery, 3800, 5);
    TEST_ASSERT_EQUAL(3, battery.level());
}

void does_not_go_back_and_forth() {
    Battery battery;
    add(battery, 3760);
    add(battery, 3740);
    TEST_ASSERT_EQUAL(2, battery.level());
    add(battery, 3770);
    TEST_ASSERT_EQUAL(2, battery.level());
    add(battery, 4150);  // charging
    TEST_ASSERT_EQUAL(4, battery.level());
}

void turns_off_when_it_is_really_empty() {
    Battery battery;
    battery.add(3300);
    battery.add(3300);
    TEST_ASSERT_FALSE(battery.isEmpty());
    battery.add(3300);
    TEST_ASSERT_TRUE(battery.isEmpty());
}

void without_a_battery_it_stays_on() {
    Battery battery;
    add(battery, 300);
    TEST_ASSERT_EQUAL(Battery::UNKNOWN, battery.level());
    TEST_ASSERT_FALSE(battery.isEmpty());
}

int main() {
    UNITY_BEGIN();
    RUN_TEST(goes_down_step_by_step);
    RUN_TEST(a_moment_of_effort_does_not_count);
    RUN_TEST(does_not_go_back_and_forth);
    RUN_TEST(turns_off_when_it_is_really_empty);
    RUN_TEST(without_a_battery_it_stays_on);
    return UNITY_END();
}
