#include <ArduinoJson.h>
#include <DeviceApi.h>
#include <SetupPage.h>
#include <unity.h>

#include <filesystem>

namespace fs = std::filesystem;

static fs::path root;
static const char INFO[] =
    R"({"id":"abc=","title":"Peer \"Gynt\"","artist":"Grieg","tracks":[{"file":"001.flac","title":"La mañana","artist":"X","duration":1}]})";

void setUp() {
    char name[] = "/tmp/retroducer-XXXXXX";
    root = mkdtemp(name);
}
void tearDown() { fs::remove_all(root); }

struct Device {
    Library library{root};
    DeviceApi api{library, "a1b2c3", [] { return DeviceApi::Space{1000, 32000000000}; }};
    Device() {
        library.load();
        api.open();
    }

    int send(const std::string& folder, const std::string& name, const std::string& content) {
        const int code = api.startFile(this, folder, name, content.size());
        if (code != 201) return code;
        // In two parts, like it arrives over WiFi
        const auto* data = reinterpret_cast<const uint8_t*>(content.data());
        const size_t half = content.size() / 2;
        api.receive(this, data, half);
        api.receive(this, data + half, content.size() - half);
        return api.finishFile(this);
    }
    JsonDocument albums() {
        JsonDocument json;
        TEST_ASSERT_FALSE(deserializeJson(json, api.albums()));
        return json;
    }
};

void tells_who_it_is_and_the_space() {
    Device device;
    TEST_ASSERT_EQUAL_STRING(R"({"id":"a1b2c3","freeBytes":1000,"totalBytes":32000000000})", device.api.status().c_str());
}

void lists_an_album_once_its_info_arrives() {
    Device device;
    TEST_ASSERT_EQUAL_STRING("[]", device.api.albums().c_str());
    TEST_ASSERT_EQUAL(201, device.send("a1", "001.flac", "audio"));
    TEST_ASSERT_EQUAL(0, device.albums().size());
    TEST_ASSERT_EQUAL(201, device.send("a1", "album.json", INFO));
    TEST_ASSERT_EQUAL(201, device.send("a2", "album.json", INFO));

    const JsonDocument albums = device.albums();
    TEST_ASSERT_EQUAL(2, albums.size());
    TEST_ASSERT_EQUAL_STRING("abc=", albums[0]["id"]);
    TEST_ASSERT_EQUAL_STRING("Peer \"Gynt\"", albums[0]["title"]);
    TEST_ASSERT_EQUAL(1, albums[0]["trackCount"].as<int>());

    // The same after turning it off and on
    TEST_ASSERT_EQUAL_STRING(device.api.albums().c_str(), Device().api.albums().c_str());
    TEST_ASSERT_EQUAL(204, device.api.removeAlbum("a1"));
    TEST_ASSERT_EQUAL(1, device.albums().size());
}

void turns_down_what_it_cannot_receive() {
    Device device;
    TEST_ASSERT_EQUAL(400, device.send("../a1", "001.flac", "audio"));
    TEST_ASSERT_EQUAL(400, device.send("a1", "", "audio"));
    TEST_ASSERT_EQUAL(400, device.api.removeAlbum(".."));
    TEST_ASSERT_EQUAL(507, device.send("a1", "001.flac", std::string(1001, 'x')));
    device.api.close();
    TEST_ASSERT_EQUAL(503, device.send("a1", "001.flac", "audio"));
    TEST_ASSERT_EQUAL(503, device.api.removeAlbum("a1"));
}

void receives_one_file_at_a_time() {
    Device device;
    const int other = 0;
    TEST_ASSERT_EQUAL(201, device.api.startFile(&other, "a1", "001.flac", 5));
    TEST_ASSERT_EQUAL(409, device.send("a2", "001.flac", "audio"));
    TEST_ASSERT_EQUAL(409, device.api.removeAlbum("a1"));
    device.api.cancelFile(&device);  // someone else's request does not cut it
    TEST_ASSERT_EQUAL(409, device.send("a2", "001.flac", "audio"));
    device.api.cancelFile(&other);
    TEST_ASSERT_EQUAL(201, device.send("a2", "001.flac", "audio"));
    TEST_ASSERT_TRUE(fs::is_empty(root / "music/a1"));
}

void a_file_with_the_wrong_length_is_discarded() {
    Device device;
    const uint8_t data[] = {1, 2, 3};
    for (const uint64_t announced : {2, 4}) {
        TEST_ASSERT_EQUAL(201, device.api.startFile(&data, "a1", "001.flac", announced));
        device.api.receive(&data, data, sizeof(data));
        TEST_ASSERT_EQUAL(500, device.api.finishFile(&data));
        TEST_ASSERT_TRUE(fs::is_empty(root / "music/a1"));
    }
}

void turning_wifi_off_discards_what_was_arriving() {
    Device device;
    const uint8_t data[] = {1, 2, 3};
    device.api.startFile(&data, "a1", "001.flac", 3);
    device.api.close();
    device.api.receive(&data, data, sizeof(data));
    TEST_ASSERT_EQUAL(503, device.api.finishFile(&data));
    TEST_ASSERT_TRUE(fs::is_empty(root / "music/a1"));
}

void the_setup_page_does_not_trust_network_names() {
    const std::string page = setupPage({"Casa", "\"><script>alert(1)</script>"}, "No pude <b>");
    TEST_ASSERT_TRUE(page.find("value=\"Casa\"") != std::string::npos);
    TEST_ASSERT_TRUE(page.find("<script>") == std::string::npos);
    TEST_ASSERT_TRUE(page.find("<b>") == std::string::npos);
}

int main() {
    UNITY_BEGIN();
    RUN_TEST(tells_who_it_is_and_the_space);
    RUN_TEST(lists_an_album_once_its_info_arrives);
    RUN_TEST(turns_down_what_it_cannot_receive);
    RUN_TEST(receives_one_file_at_a_time);
    RUN_TEST(a_file_with_the_wrong_length_is_discarded);
    RUN_TEST(turning_wifi_off_discards_what_was_arriving);
    RUN_TEST(the_setup_page_does_not_trust_network_names);
    return UNITY_END();
}
