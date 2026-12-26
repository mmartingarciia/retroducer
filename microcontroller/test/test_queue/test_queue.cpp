#include <Queue.h>
#include <unity.h>

#include <set>

void setUp() {}
void tearDown() {}

static uint32_t last(uint32_t n) { return n - 1; }
static uint32_t first(uint32_t) { return 0; }

void follows_the_list_and_stops_at_the_ends() {
    Queue queue(first);
    queue.load(3, 1);
    TEST_ASSERT_EQUAL(1, queue.current());
    TEST_ASSERT_TRUE(queue.skip(1));
    TEST_ASSERT_EQUAL(2, queue.current());
    TEST_ASSERT_FALSE(queue.skip(1));
    TEST_ASSERT_EQUAL(2, queue.current());
    TEST_ASSERT_TRUE(queue.skip(-2));
    TEST_ASSERT_FALSE(queue.skip(-1));
}

void shuffled_plays_every_track_once() {
    for (auto random : {first, last}) {
        Queue queue(random);
        queue.load(6, 2);
        queue.toggleShuffle();
        TEST_ASSERT_EQUAL(2, queue.current());
        std::set<int> played;
        do played.insert(queue.current());
        while (queue.skip(1));
        TEST_ASSERT_EQUAL(6, played.size());
    }
}

void leaving_shuffle_goes_back_to_the_list_order() {
    Queue queue(last);
    queue.toggleShuffle();
    queue.load(4, 1);
    queue.toggleShuffle();
    TEST_ASSERT_EQUAL(1, queue.current());
    queue.skip(1);
    TEST_ASSERT_EQUAL(2, queue.current());
}

void shuffled_without_a_track_starts_anywhere() {
    Queue queue(last);
    queue.toggleShuffle();
    queue.load(4);
    TEST_ASSERT_EQUAL(3, queue.current());
}

void empty_does_not_break() {
    Queue queue(first);
    queue.load(0);
    queue.toggleShuffle();
    queue.load(0);
    TEST_ASSERT_EQUAL(Queue::NONE, queue.current());
    TEST_ASSERT_FALSE(queue.skip(1));
}

int main() {
    UNITY_BEGIN();
    RUN_TEST(follows_the_list_and_stops_at_the_ends);
    RUN_TEST(shuffled_plays_every_track_once);
    RUN_TEST(leaving_shuffle_goes_back_to_the_list_order);
    RUN_TEST(shuffled_without_a_track_starts_anywhere);
    RUN_TEST(empty_does_not_break);
    return UNITY_END();
}
