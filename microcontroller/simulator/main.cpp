// The device in a window: the same menu, screens and player, with the computer's sound as the headphones.
// Reads the card of backend/device/simulator.js, so it has the albums that were sent to it from the webapp.
#include <Battery.h>
#include <Gestures.h>
#include <Library.h>
#include <Menu.h>
#include <Painter.h>
#include <Player.h>
#include <SDL2/SDL.h>
#include <Screens.h>

#include <atomic>
#include <cstdio>
#include <filesystem>
#include <random>
#include <thread>

namespace {
constexpr int SCALE = 4;
constexpr uint32_t SLEEP_AFTER_MS = 15000;
constexpr uint32_t NOTICE_MS = 3000;
constexpr uint32_t FAKE_WAIT_MS = 3000;  // what looking for headphones or a network takes here
const char* const FAKE_HEADPHONES[] = {"Auriculares de prueba", "Parlante de prueba"};

class Simulator {
public:
    explicit Simulator(const std::string& card)
        : library(card),
          player(library, 8192, [](uint32_t n) { return std::random_device{}() % n; }),
          menu(library),
          playing(player, library),
          painter(screen) {
        library.load();
        menu.open(Menu::Page::Main);
        screen.setColorDepth(16);
        screen.createSprite(Painter::WIDTH, Painter::HEIGHT);
        painter.begin();
    }

    void run();

private:
    void readEvents();
    void useWheel(Gesture gesture, uint32_t now);
    void act(Menu::Action action, uint32_t now);
    void updateHeadphones(uint32_t now);
    View view(uint32_t now);
    void turnOn(uint32_t now);
    void turnOff();
    void draw(SDL_Renderer* renderer, SDL_Texture* texture);
    void notify(const std::string& text, uint32_t now) {
        notice = text;
        noticeAt = touchedAt = now;
    }

    Library library;
    Player player;
    Menu menu;
    PlayingScreen playing;
    lgfx::LGFX_Sprite screen;
    Painter painter;
    Gestures gestures;

    bool isOff = false;
    std::string saved;  // what the device keeps when it is off
    uint32_t pressedSince = 0;
    bool wasReleased = false;
    int battery = Battery::MAX;

    std::atomic<bool> isOpen{true};
    int turn = 0;
    bool isPressed = false;
    bool isDark = false;
    uint32_t touchedAt = 0;

    std::string connectedTo = FAKE_HEADPHONES[0];
    bool areHeadphonesNear = true;
    uint32_t searchingSince = 0;
    uint32_t waitingSince = 0;
    ReceivingScreen receiving;
    uint32_t receivingSince = 0;
    std::string notice;
    uint32_t noticeAt = 0;
};

void Simulator::run() {
    SDL_Window* window = SDL_CreateWindow("Retroducer", SDL_WINDOWPOS_CENTERED, SDL_WINDOWPOS_CENTERED,
                                          Painter::WIDTH * SCALE, Painter::HEIGHT * SCALE, 0);
    SDL_Renderer* renderer = SDL_CreateRenderer(window, -1, 0);
    SDL_Texture* texture = SDL_CreateTexture(renderer, SDL_PIXELFORMAT_RGB24, SDL_TEXTUREACCESS_STREAMING,
                                             Painter::WIDTH, Painter::HEIGHT);
    SDL_AudioSpec sound{};
    sound.freq = 44100;
    sound.format = AUDIO_S16SYS;
    sound.channels = 2;
    sound.samples = 1024;
    sound.userdata = &player;
    sound.callback = [](void* player, Uint8* target, int bytes) {
        static_cast<Player*>(player)->render(reinterpret_cast<AudioFrame*>(target), bytes / sizeof(AudioFrame));
    };
    const SDL_AudioDeviceID speaker = SDL_OpenAudioDevice(nullptr, 0, &sound, nullptr, 0);
    if (!speaker) std::printf("Sin sonido: %s\n", SDL_GetError());
    else SDL_PauseAudioDevice(speaker, 0);
    std::thread filling([this] {
        while (isOpen) {
            if (!player.fill()) SDL_Delay(10);
        }
    });

    while (isOpen) {
        const uint32_t now = SDL_GetTicks() + 1;
        readEvents();
        if (isOff) {
            // Holding for a second turns it on, once the press that turned it off is released
            if (!isPressed) {
                pressedSince = now;
                wasReleased = true;
            }
            if (wasReleased && now - pressedSince >= Gestures::HOLD_MS) turnOn(now);
            turn = 0;
            draw(renderer, texture);
            SDL_Delay(10);
            continue;
        }
        const Gesture gesture = gestures.update(isPressed, now);
        if (gesture == Gesture::LongHold) {
            turnOff();
            continue;
        }
        if (turn || gesture != Gesture::None) {
            touchedAt = now;
            useWheel(gesture, now);
            turn = 0;
        }
        gestures.setMaxClicks(menu.page() == Menu::Page::Playing ? 3 : 1);
        updateHeadphones(now);

        isDark = now - touchedAt >= SLEEP_AFTER_MS && receiving.phase != ReceivingScreen::Phase::Setup;
        if (isDark && menu.page() != Menu::Page::Receiving && player.state() != Player::State::Stopped) {
            menu.open(Menu::Page::Playing);
        }
        painter.show(view(now));
        do painter.paint(now);
        while (!painter.isDone());
        draw(renderer, texture);
        SDL_Delay(10);
    }
    filling.join();
    if (speaker) SDL_CloseAudioDevice(speaker);
    SDL_DestroyWindow(window);
}

void Simulator::readEvents() {
    SDL_Event event;
    while (SDL_PollEvent(&event)) {
        if (event.type == SDL_QUIT) isOpen = false;
        if (event.type == SDL_MOUSEWHEEL) turn -= event.wheel.y;
        if (event.type == SDL_MOUSEBUTTONDOWN) isPressed = true;
        if (event.type == SDL_MOUSEBUTTONUP) isPressed = false;
        if (event.type != SDL_KEYDOWN && event.type != SDL_KEYUP) continue;
        const bool isDown = event.type == SDL_KEYDOWN;
        const SDL_Keycode key = event.key.keysym.sym;
        if (key == SDLK_SPACE || key == SDLK_RETURN) isPressed = isDown;
        if (isDown && (key == SDLK_DOWN || key == SDLK_RIGHT)) turn++;
        if (isDown && (key == SDLK_UP || key == SDLK_LEFT)) turn--;
        if (isDown && key == SDLK_b && !event.key.repeat) {
            battery = battery ? battery - 1 : Battery::MAX;
            if (!battery) notify("Queda poca batería", SDL_GetTicks());
        }
        if (isDown && key == SDLK_h && !event.key.repeat) areHeadphonesNear = !areHeadphonesNear;
    }
}

void Simulator::useWheel(Gesture gesture, uint32_t now) {
    if (gesture == Gesture::Hold) return act(menu.hold(), now);
    if (menu.page() != Menu::Page::Playing) {
        if (turn) menu.turn(turn);
        if (gesture == Gesture::Click) act(menu.click(), now);
        return;
    }
    if (turn) {
        player.volume().change(turn);
        playing.showVolume(now);
    }
    if (gesture == Gesture::Click) player.toggle();
    if (gesture == Gesture::DoubleClick) player.next();
    if (gesture == Gesture::TripleClick) player.previous();
}

void Simulator::act(Menu::Action action, uint32_t now) {
    switch (action) {
        case Menu::Action::None:
            break;
        case Menu::Action::PlayAlbum:
        case Menu::Action::PlayEverything:
            if (action == Menu::Action::PlayAlbum) player.playAlbum(menu.album(), menu.track());
            else player.playEverything();
            if (player.state() != Player::State::Stopped) menu.open(Menu::Page::Playing);
            else notify(library.albums().empty() ? "Todavía no hay música" : "No pude leer la música", now);
            break;
        case Menu::Action::Receive:
        case Menu::Action::ChangeWifi:
            player.closeCard();
            menu.open(Menu::Page::Receiving);
            receiving = {};
            receiving.phase = action == Menu::Action::Receive ? ReceivingScreen::Phase::Connecting : ReceivingScreen::Phase::Setup;
            receiving.network = action == Menu::Action::Receive ? "Mi casa" : "Retroducer-51a01d";
            receiving.password = "48210937";
            receivingSince = now;
            break;
        case Menu::Action::StopReceiving:
            receiving = {};
            library.load();  // what arrived from the webapp meanwhile
            player.reopenCard();
            break;
        case Menu::Action::OpenHeadphones:
            if (connectedTo.empty()) searchingSince = now;
            break;
        case Menu::Action::SearchHeadphones:
            searchingSince = now;
            break;
        case Menu::Action::ConnectHeadphones:
            areHeadphonesNear = true;
            connectedTo = FAKE_HEADPHONES[menu.headphones()];
            notify("Conectado a " + connectedTo, now);
            break;
    }
}

void Simulator::turnOff() {
    player.pause();
    saved = player.bookmark().text();
    receiving = {};
    wasReleased = false;
    isOff = isDark = true;
}

void Simulator::turnOn(uint32_t now) {
    isOff = isDark = false;
    touchedAt = now;
    gestures.ignorePress();
    library.load();
    player.reopenCard();
    const Bookmark bookmark = Bookmark::parse(saved);
    if (player.resume(bookmark)) menu.open(Menu::Page::Playing);
    else menu.open(bookmark.isEmpty() ? Menu::Page::Main : Menu::Page::Albums);
}

void Simulator::updateHeadphones(uint32_t now) {
    if (!areHeadphonesNear && !connectedTo.empty()) {
        connectedTo.clear();
        notify("Se cortaron los auriculares", now);
    }
    if (areHeadphonesNear && connectedTo.empty()) {
        connectedTo = FAKE_HEADPHONES[0];
        notify("Conectado a " + connectedTo, now);
    }
    player.setOutputReady(!connectedTo.empty());
    if (player.state() != Player::State::Waiting) {
        waitingSince = now;
    } else if (now - waitingSince >= FAKE_WAIT_MS) {
        player.pause();
        notify("No encontré los auriculares", now);
    }

    Menu::HeadphoneList list;
    list.connectedTo = connectedTo;
    if (searchingSince) {
        list.isSearching = now - searchingSince < FAKE_WAIT_MS;
        if (!list.isSearching) list.names.assign(std::begin(FAKE_HEADPHONES), std::end(FAKE_HEADPHONES));
    }
    if (menu.page() == Menu::Page::Headphones) menu.setHeadphones(list);
    if (receiving.phase == ReceivingScreen::Phase::Connecting && now - receivingSince >= FAKE_WAIT_MS) {
        receiving.phase = ReceivingScreen::Phase::Ready;
    }
}

View Simulator::view(uint32_t now) {
    menu.setBattery(battery);
    menu.setHasMusic(player.state() != Player::State::Stopped);
    View view;
    if (menu.page() == Menu::Page::Playing) playing.show(view, now);
    else if (menu.page() == Menu::Page::Receiving) receiving.show(view);
    else menu.show(view);
    if (now - noticeAt >= NOTICE_MS) notice.clear();
    view.notice = notice;
    return view;
}

void Simulator::draw(SDL_Renderer* renderer, SDL_Texture* texture) {
    static uint8_t pixels[Painter::WIDTH * Painter::HEIGHT * 3];
    uint8_t* pixel = pixels;
    for (int y = 0; y < Painter::HEIGHT; y++) {
        for (int x = 0; x < Painter::WIDTH; x++) {
            const lgfx::bgr888_t color = isDark ? lgfx::bgr888_t(0, 0, 0) : screen.readPixelRGB(x, y);
            *pixel++ = color.r;
            *pixel++ = color.g;
            *pixel++ = color.b;
        }
    }
    SDL_UpdateTexture(texture, nullptr, pixels, Painter::WIDTH * 3);
    SDL_RenderCopy(renderer, texture, nullptr, nullptr);
    SDL_RenderPresent(renderer);
}
}  // namespace

int main(int argc, char** argv) {
    // The program is in microcontroller/.pio/build/simulator
    const auto program = std::filesystem::absolute(argv[0]).parent_path();
    const std::string card = argc > 1 ? argv[1] : (program / "../../../../backend/device/simulated-sd").lexically_normal().string();
    std::printf("Música: %s\n", card.c_str());
    std::puts("Rueda o flechas: girar   Clic o espacio: apretar (mantener 1 s: menú o prender; 3 s: apagar)   H: alejar los auriculares   B: gastar la batería");
    if (SDL_Init(SDL_INIT_VIDEO | SDL_INIT_AUDIO)) {
        std::printf("SDL no arrancó: %s\n", SDL_GetError());
        return 1;
    }
    Simulator(card).run();
    SDL_Quit();
}
