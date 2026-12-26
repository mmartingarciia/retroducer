#include <Painter.h>
#include <unity.h>

#include <memory>
#include <vector>

static std::unique_ptr<lgfx::LGFX_Sprite> screen;
static std::unique_ptr<Painter> painter;

void setUp() {
    screen = std::make_unique<lgfx::LGFX_Sprite>();
    screen->setColorDepth(16);
    screen->createSprite(Painter::WIDTH, Painter::HEIGHT);
    painter = std::make_unique<Painter>(*screen);
    TEST_ASSERT_TRUE(painter->begin());
}
void tearDown() {
    painter.reset();
    screen.reset();
}

static std::vector<uint16_t> imageAt(uint32_t ms) {
    for (int i = 0; i < 10; i++) painter->paint(ms);
    std::vector<uint16_t> pixels;
    for (int y = 0; y < Painter::HEIGHT; y++) {
        for (int x = 0; x < Painter::WIDTH; x++) pixels.push_back(screen->readPixel(x, y));
    }
    return pixels;
}

static View playing(const std::string& title) {
    View view;
    view.kind = View::Kind::Playing;
    view.title = title;
    return view;
}

void draws_one_strip_at_a_time() {
    painter->show(playing("La mañana"));
    int paints = 0;
    while (!painter->isDone()) {
        painter->paint(100);
        paints++;
    }
    TEST_ASSERT_EQUAL(5, paints);
}

void only_a_long_title_moves() {
    painter->show(playing("La mañana"));
    const auto still = imageAt(100);
    TEST_ASSERT_TRUE(still == imageAt(4000));

    painter->show(playing("Sonata for Piano and Cello in G minor, op. 65"));
    const auto start = imageAt(5000);
    TEST_ASSERT_TRUE(start == imageAt(6000));  // waits, so the beginning can be read
    TEST_ASSERT_FALSE(start == imageAt(9000));
}

void a_second_passing_does_not_restart_the_title() {
    View view = playing("Sonata for Piano and Cello in G minor, op. 65");
    painter->show(view);
    const auto start = imageAt(1000);
    imageAt(4000);
    view.second = 0;
    view.artist = " ";  // another view that looks the same
    painter->show(view);
    TEST_ASSERT_FALSE(start == imageAt(4100));
}

void draws_any_view() {
    View view;
    view.hint = "…";
    painter->show(view);
    imageAt(100);
    view.rows = {{std::string(300, 'W'), "ř"}, {"\xF0\x9F\x8E\xB5 日本 \xC3", ""}, {"", ""}};
    view.total = 60000;
    view.first = 59997;
    view.selected = 2;
    view.notice = std::string(300, 'W');
    painter->show(view);
    imageAt(200);
    view.kind = View::Kind::Playing;
    view.second = 9;
    view.seconds = 3;
    painter->show(view);
    imageAt(300);
    TEST_ASSERT_TRUE(painter->isDone());
}

int main() {
    UNITY_BEGIN();
    RUN_TEST(draws_one_strip_at_a_time);
    RUN_TEST(only_a_long_title_moves);
    RUN_TEST(a_second_passing_does_not_restart_the_title);
    RUN_TEST(draws_any_view);
    return UNITY_END();
}
