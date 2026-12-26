#include <Menu.h>
#include <Screens.h>
#include <unity.h>

#include <filesystem>
#include <fstream>
#include <memory>

namespace fs = std::filesystem;
using Page = Menu::Page;
using Action = Menu::Action;

static fs::path root;
static std::unique_ptr<Library> library;

void setUp() {
    char name[] = "/tmp/retroducer-XXXXXX";
    root = mkdtemp(name);
    library = std::make_unique<Library>(root);
}
void tearDown() { fs::remove_all(root); }

/** Albums "Uno".."N", each one with that many tracks. */
static void fillCard(int albums, int tracks) {
    for (int a = 1; a <= albums; a++) {
        const fs::path folder = root / "music" / ("a" + std::to_string(a));
        fs::create_directories(folder);
        std::ofstream json(folder / "album.json");
        json << R"({"id":"x","title":"Disco )" << a << R"(","artist":"Alguien","tracks":[)";
        for (int t = 1; t <= tracks; t++) {
            json << (t > 1 ? "," : "") << R"({"file":"00)" << t << R"(.flac","title":"Tema )" << t << R"(","artist":"Alguien","duration":60})";
        }
        json << "]}";
    }
    library->load();
}

static View viewOf(const Menu& menu) {
    View view;
    menu.show(view);
    return view;
}

void goes_from_the_menu_to_a_track() {
    fillCard(5, 3);
    Menu menu(*library);
    menu.open(Page::Main);
    TEST_ASSERT_TRUE(menu.click() == Action::None);
    TEST_ASSERT_TRUE(menu.page() == Page::Albums);
    menu.turn(1);
    menu.click();
    TEST_ASSERT_TRUE(menu.page() == Page::Tracks);
    TEST_ASSERT_EQUAL_STRING("Disco 2", viewOf(menu).heading.c_str());
    TEST_ASSERT_EQUAL_STRING("Reproducir todo", viewOf(menu).rows[0].text.c_str());
    TEST_ASSERT_EQUAL(0, menu.track());
    menu.turn(3);
    TEST_ASSERT_TRUE(menu.click() == Action::PlayAlbum);
    TEST_ASSERT_EQUAL(2, menu.track());
    TEST_ASSERT_EQUAL_STRING("Disco 2", menu.album().title.c_str());
}

void the_chosen_row_is_always_in_sight() {
    fillCard(8, 1);
    Menu menu(*library);
    menu.open(Page::Albums);
    for (const int step : {1, 1, 1, 9, -2, -1, -9, 5}) {
        menu.turn(step);
        const View view = viewOf(menu);
        TEST_ASSERT_EQUAL(3, view.rows.size());
        TEST_ASSERT_EQUAL(8, view.total);
        const std::string expected = library->albums()[view.first + view.selected].title;
        TEST_ASSERT_EQUAL_STRING(expected.c_str(), view.rows[view.selected].text.c_str());
        TEST_ASSERT_EQUAL_STRING(expected.c_str(), menu.album().title.c_str());
    }
}

void hold_goes_back_one_page_at_a_time() {
    fillCard(3, 1);
    Menu menu(*library);
    menu.open(Page::Albums);
    menu.turn(2);
    menu.click();
    menu.hold();
    TEST_ASSERT_TRUE(menu.page() == Page::Albums);
    TEST_ASSERT_EQUAL_STRING("Disco 3", menu.album().title.c_str());  // where it was
    menu.hold();
    TEST_ASSERT_TRUE(menu.page() == Page::Main);
    menu.hold();
    TEST_ASSERT_TRUE(menu.page() == Page::Main);  // nothing is playing
    menu.setHasMusic(true);
    menu.hold();
    TEST_ASSERT_TRUE(menu.page() == Page::Playing);
    menu.hold();
    TEST_ASSERT_TRUE(menu.page() == Page::Main);
    menu.open(Page::Receiving);
    TEST_ASSERT_TRUE(menu.hold() == Action::StopReceiving);
}

void an_empty_card_or_fewer_albums_do_no_harm() {
    Menu menu(*library);
    menu.open(Page::Albums);
    menu.turn(3);
    TEST_ASSERT_TRUE(menu.click() == Action::None);
    TEST_ASSERT_TRUE(menu.page() == Page::Albums);
    TEST_ASSERT_EQUAL_STRING("Todavía no hay música", viewOf(menu).hint.c_str());

    fillCard(6, 1);
    menu.open(Page::Albums);
    menu.turn(5);
    library->remove("a5");
    library->remove("a6");
    menu.open(Page::Albums);
    TEST_ASSERT_EQUAL_STRING("Disco 4", menu.album().title.c_str());
}

void lists_the_headphones_as_they_appear() {
    Menu menu(*library);
    menu.open(Page::Settings);
    TEST_ASSERT_TRUE(menu.click() == Action::OpenHeadphones);
    menu.setHeadphones({{}, true, ""});
    TEST_ASSERT_TRUE(menu.click() == Action::None);
    menu.setHeadphones({{"A", "B"}, true, ""});
    menu.turn(1);
    TEST_ASSERT_TRUE(menu.click() == Action::ConnectHeadphones);
    TEST_ASSERT_EQUAL(1, menu.headphones());
    menu.setHeadphones({{"A", "B"}, false, "B"});
    menu.turn(1);
    TEST_ASSERT_TRUE(menu.click() == Action::SearchHeadphones);
    TEST_ASSERT_EQUAL_STRING("Conectado a B", viewOf(menu).rows[2].detail.c_str());
}

void shows_the_volume_for_a_moment() {
    Player player(*library, 1024, [](uint32_t) { return 0; });
    PlayingScreen screen(player, *library);
    screen.showVolume(1000);
    View during, after;
    screen.show(during, 2000);
    screen.show(after, 2600);
    TEST_ASSERT_EQUAL(50, during.volume);
    TEST_ASSERT_EQUAL(-1, after.volume);
}

int main() {
    UNITY_BEGIN();
    RUN_TEST(goes_from_the_menu_to_a_track);
    RUN_TEST(the_chosen_row_is_always_in_sight);
    RUN_TEST(hold_goes_back_one_page_at_a_time);
    RUN_TEST(an_empty_card_or_fewer_albums_do_no_harm);
    RUN_TEST(lists_the_headphones_as_they_appear);
    RUN_TEST(shows_the_volume_for_a_moment);
    return UNITY_END();
}
