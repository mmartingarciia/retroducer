#include <Library.h>
#include <SortKey.h>
#include <Upload.h>
#include <unity.h>

#include <filesystem>
#include <fstream>

namespace fs = std::filesystem;

static fs::path root;

void setUp() {
    char name[] = "/tmp/retroducer-XXXXXX";
    root = mkdtemp(name);
    fs::create_directories(root / "music");
}
void tearDown() { fs::remove_all(root); }

static void put(const std::string& folder, const std::string& name, const std::string& content) {
    fs::create_directories(root / "music" / folder);
    std::ofstream(root / "music" / folder / name) << content;
}

// Same shape as what transfer-queue.js sends
static std::string albumJson(const std::string& title, const std::string& artist) {
    return R"({"id":"id-)" + title + R"(","title":")" + title + R"(","artist":")" + artist +
           R"(","tracks":[{"file":"001.flac","title":"I. \"Allegro\" {]","artist":"Orquesta","duration":541.3},)"
           R"({"file":"002.flac","title":"Canción","artist":"Orquesta","duration":null}]})";
}

void lists_albums_in_the_same_order_as_the_webapp() {
    put("a1", "album.json", albumJson("Cuarteto n.º 10", "Antonín Dvořák"));
    put("a2", "album.json", albumJson("Cuarteto n.º 2", "Antonín Dvořák"));
    put("a3", "album.json", albumJson("Zeta", "Álvaro"));
    Library library(root);
    library.load();
    TEST_ASSERT_EQUAL(3, library.albums().size());
    TEST_ASSERT_EQUAL_STRING("a3", library.albums()[0].folder.c_str());
    TEST_ASSERT_EQUAL_STRING("a2", library.albums()[1].folder.c_str());
    TEST_ASSERT_EQUAL_STRING("a1", library.albums()[2].folder.c_str());
    TEST_ASSERT_EQUAL_STRING("Antonín Dvořák", library.albums()[2].artist.c_str());
    TEST_ASSERT_EQUAL(2, library.albums()[2].trackCount);
    TEST_ASSERT_EQUAL(1, library.find("a2"));
    TEST_ASSERT_EQUAL(-1, library.find("nope"));
}

void reads_tracks_one_by_one() {
    put("a1", "album.json", albumJson("Uno", "Alguien"));
    Library library(root);
    library.load();
    const TrackList tracks(library, library.albums()[0].folder);
    Track track;
    TEST_ASSERT_EQUAL(2, tracks.size());
    TEST_ASSERT_TRUE(tracks.read(1, track));
    TEST_ASSERT_EQUAL_STRING("Canción", track.title.c_str());
    TEST_ASSERT_EQUAL(0, track.seconds);
    TEST_ASSERT_TRUE(tracks.read(0, track));
    TEST_ASSERT_EQUAL_STRING("I. \"Allegro\" {]", track.title.c_str());
    TEST_ASSERT_EQUAL_STRING((root / "music/a1/001.flac").c_str(), track.path.c_str());
    TEST_ASSERT_EQUAL(541, track.seconds);
    TEST_ASSERT_FALSE(tracks.read(2, track));
}

void leaves_out_incomplete_albums() {
    put("half", "001.flac", "audio");
    const std::string whole = albumJson("Uno", "Alguien");
    for (size_t length = 0; length < whole.size(); length++) {
        put("cut", "album.json", whole.substr(0, length));
        Library library(root);
        library.load();
        TEST_ASSERT_EQUAL(0, library.albums().size());
    }
}

void without_a_card_it_is_empty() {
    Library library("/does/not/exist");
    library.load();
    TEST_ASSERT_EQUAL(0, library.albums().size());
    TEST_ASSERT_FALSE(Upload(library, "a1", "001.flac").isOpen());
}

void removes_an_album() {
    put("a1", "album.json", albumJson("Uno", "Alguien"));
    put("a1", "001.flac", "audio");
    put("a2", "album.json", albumJson("Dos", "Alguien"));
    Library library(root);
    library.load();
    TEST_ASSERT_TRUE(library.sizeBytes(library.albums()[library.find("a1")]) > 5);
    TEST_ASSERT_EQUAL_STRING("id-Uno", library.readId(library.albums()[library.find("a1")]).c_str());
    TEST_ASSERT_TRUE(library.remove("a1"));
    TEST_ASSERT_FALSE(fs::exists(root / "music/a1"));
    TEST_ASSERT_EQUAL(1, library.albums().size());
    TEST_ASSERT_TRUE(library.remove("a1"));  // same as the simulator: deleting twice is fine
    TEST_ASSERT_FALSE(library.remove(".."));
    TEST_ASSERT_FALSE(library.remove(""));
    TEST_ASSERT_TRUE(fs::exists(root / "music/a2/album.json"));
}

void only_accepts_safe_names() {
    for (const char* name : {"001.flac", "album.json", "a1b2c3", "a_b"}) TEST_ASSERT_TRUE_MESSAGE(Library::isSafeName(name), name);
    for (const char* name : {"", ".", "..", "../x", "a/b", ".tmp", "a.", "a.b.c", "a b", "a\\b"}) {
        TEST_ASSERT_FALSE_MESSAGE(Library::isSafeName(name), name);
    }
}

static bool send(const Library& library, const std::string& content) {
    Upload upload(library, "nuevo", "album.json");
    return upload.write(reinterpret_cast<const uint8_t*>(content.data()), content.size()) && upload.finish();
}

void receives_files_and_replaces_them() {
    Library library(root);
    TEST_ASSERT_TRUE(send(library, albumJson("Viejo", "Alguien")));
    TEST_ASSERT_TRUE(send(library, albumJson("Nuevo", "Alguien")));
    library.load();
    TEST_ASSERT_EQUAL_STRING("Nuevo", library.albums()[0].title.c_str());
}

void a_cut_transfer_leaves_nothing_behind() {
    Library library(root);
    {
        Upload upload(library, "nuevo", "001.flac");
        TEST_ASSERT_TRUE(upload.isOpen());
        upload.write(reinterpret_cast<const uint8_t*>("abc"), 3);
    }
    TEST_ASSERT_TRUE(fs::is_empty(root / "music/nuevo"));
}

void compares_names_like_a_person() {
    TEST_ASSERT_TRUE(compareNames("Édouard", "Erik") < 0);
    TEST_ASSERT_TRUE(compareNames("erik", "Frédéric") < 0);
    TEST_ASSERT_TRUE(compareNames("Op. 9", "Op. 10") < 0);
    TEST_ASSERT_TRUE(compareNames("Žižka", "Zorro") < 0);
    TEST_ASSERT_TRUE(compareNames("Uno", "Uno más") < 0);
    TEST_ASSERT_EQUAL(0, compareNames("Dvořák", "dvorak"));
    TEST_ASSERT_EQUAL(0, compareNames("n 007", "n 7"));
}

int main() {
    UNITY_BEGIN();
    RUN_TEST(lists_albums_in_the_same_order_as_the_webapp);
    RUN_TEST(reads_tracks_one_by_one);
    RUN_TEST(leaves_out_incomplete_albums);
    RUN_TEST(without_a_card_it_is_empty);
    RUN_TEST(removes_an_album);
    RUN_TEST(only_accepts_safe_names);
    RUN_TEST(receives_files_and_replaces_them);
    RUN_TEST(a_cut_transfer_leaves_nothing_behind);
    RUN_TEST(compares_names_like_a_person);
    return UNITY_END();
}
