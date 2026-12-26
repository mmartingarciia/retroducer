#include "App.h"

#include <Arduino.h>

#include <utility>

#include "DeviceId.h"
#include "SdCard.h"

namespace {
// 32 KB, almost 0.2 seconds: what the card can take to answer without being heard
constexpr size_t BUFFER_FRAMES = 8192;
constexpr uint32_t SOUND_STACK = 8192;
constexpr UBaseType_t SOUND_PRIORITY = 3;  // above the main loop
constexpr BaseType_t SOUND_CORE = 1;       // Bluetooth uses the other one
constexpr uint32_t SOUND_WAIT_MS = 10;
constexpr uint32_t CLOSE_SOUND_MS = 1000;  // lets the headphones finish what they already received

constexpr uint32_t VIEW_EVERY_MS = 50;
constexpr uint32_t SHOW_NOTICE_MS = 3000;
constexpr uint32_t NEWS_STAY_MS = 2000;  // between one file and the next it is still receiving

constexpr uint32_t SHOW_GOODBYE_MS = 1000;
constexpr uint32_t TURN_OFF_AFTER_MS = 10 * 60 * 1000;

uint32_t randomBelow(uint32_t n) { return esp_random() % n; }
}  // namespace

App* App::instance = nullptr;

App::App()
    : library(SdCard::ROOT),
      player(library, BUFFER_FRAMES, randomBelow),
      headphones(render),
      savedVolume(player.volume()),
      savedPlace(player),
      api(library, deviceId(), SdCard::space),
      server(api),
      network(deviceId()),
      menu(library),
      playing(player, library) {
    instance = this;
}

void App::begin(bool isPressed) {
    if (!display.begin()) Serial.println("The screen did not start");
    encoder.begin();
    if (isPressed) encoder.ignorePress();
    savedVolume.begin();
    hasCard = SdCard::begin();
    if (!hasCard) notify("No encuentro la tarjeta");
    library.load();
    const Bookmark bookmark = SavedPlace::read();
    if (player.resume(bookmark)) menu.open(Menu::Page::Playing);
    else menu.open(bookmark.isEmpty() || !hasCard ? Menu::Page::Main : Menu::Page::Albums);
    usedAt = millis();
    xTaskCreatePinnedToCore(soundTask, "sound", SOUND_STACK, this, SOUND_PRIORITY, nullptr, SOUND_CORE);
    startBluetooth();
}

void App::update() {
    readControls();
    headphones.update();
    watchHeadphones();
    joinSoundAndHeadphones();
    updateNetwork();
    savedVolume.update();
    savedPlace.update();
    updatePower();
    updateScreen();
}

// ---- What the user does

void App::readControls() {
    // Only what is playing has double and triple clicks. In a list the click answers at once
    encoder.setMaxClicks(menu.page() == Menu::Page::Playing ? 3 : 1);
    const int turn = encoder.readTurn();
    const Gesture gesture = encoder.readGesture();
    const Headphones::Button button = headphones.readButton();
    if (gesture == Gesture::LongHold) turnOff("Apagando…");
    if (turn || gesture != Gesture::None || button != Headphones::Button::None) usedAt = millis();
    if (pending != Menu::Action::None) return;

    if (turn || gesture != Gesture::None) {
        display.wake();
        viewedAt = 0;
        useWheel(turn, gesture);
    }
    if (menu.page() == Menu::Page::Receiving) return;
    if (button == Headphones::Button::Play) player.play();
    if (button == Headphones::Button::Pause) player.pause();
    if (button == Headphones::Button::Next) player.next();
    if (button == Headphones::Button::Previous) player.previous();
}

void App::useWheel(int turn, Gesture gesture) {
    if (gesture == Gesture::Hold) return run(menu.hold());
    if (menu.page() != Menu::Page::Playing) {
        if (turn) menu.turn(turn);
        if (gesture == Gesture::Click) run(menu.click());
        return;
    }
    if (turn) {
        player.volume().change(turn);
        playing.showVolume(millis());
    }
    if (gesture == Gesture::Click) player.toggle();
    if (gesture == Gesture::DoubleClick) player.next();
    if (gesture == Gesture::TripleClick) player.previous();
}

void App::run(Menu::Action action) {
    switch (action) {
        case Menu::Action::None:
            break;
        case Menu::Action::PlayAlbum:
        case Menu::Action::PlayEverything:
            play(action);
            break;
        case Menu::Action::Receive:
        case Menu::Action::ChangeWifi:
            menu.open(Menu::Page::Receiving);
            pending = action;
            break;
        case Menu::Action::StopReceiving:
            menu.open(Menu::Page::Receiving);  // until it is really off
            pending = action;
            break;
        case Menu::Action::OpenHeadphones:
            // Looking for new ones would cut the sound of the ones that are connected
            if (headphones.state() != Headphones::State::Connected) headphones.search();
            break;
        case Menu::Action::SearchHeadphones:
            headphones.search();
            break;
        case Menu::Action::ConnectHeadphones:
            if (menu.headphones() < offered.size()) connectTo(offered[menu.headphones()]);
            break;
    }
}

void App::play(Menu::Action action) {
    if (action == Menu::Action::PlayAlbum) player.playAlbum(menu.album(), menu.track());
    else player.playEverything();
    if (player.state() == Player::State::Stopped) {
        notify(library.albums().empty() ? "Todavía no hay música" : "No pude leer la música");
    } else {
        menu.open(Menu::Page::Playing);
    }
}

// ---- Sound

void App::startBluetooth() {
    if (!headphones.begin()) notify("No arrancó el Bluetooth");
    headphones.connectLast();
}

void App::connectTo(const Headphones::Device& device) {
    headphones.connect(device);
    isAwaitingHeadphones = true;
}

void App::watchHeadphones() {
    using State = Headphones::State;
    const State state = headphones.state();
    if (state == lastHeadphones) return;
    const State previous = std::exchange(lastHeadphones, state);
    if (state == State::Off) {
        isAwaitingHeadphones = false;
    } else if (state == State::Connected) {
        notify("Conectado a " + headphones.device().name);
        isAwaitingHeadphones = false;
    } else if (previous == State::Connected && !isAwaitingHeadphones) {
        notify("Se cortaron los auriculares");
    } else if (previous == State::Connecting && isAwaitingHeadphones) {
        notify("No encontré los auriculares");
        isAwaitingHeadphones = false;
        player.setOutputReady(false);
        if (player.state() == Player::State::Waiting) player.pause();
    }
}

void App::joinSoundAndHeadphones() {
    const Headphones::State state = headphones.state();
    player.setOutputReady(state == Headphones::State::Connected);

    if (player.state() == Player::State::Playing) {
        playedAt = millis();
        headphones.setPlaying(true);
    } else if (millis() - playedAt >= CLOSE_SOUND_MS) {
        headphones.setPlaying(false);
    }

    // Play without headphones: looks for the last ones, and if they do not appear watchHeadphones() pauses
    if (player.state() != Player::State::Waiting || state == Headphones::State::Connected) return;
    if (state == Headphones::State::Connecting) {
        isAwaitingHeadphones = true;
    } else if (headphones.connectLast()) {
        isAwaitingHeadphones = true;
    } else {
        player.pause();
        notify("Elegí tus auriculares");
    }
}

void App::render(AudioFrame* target, size_t count) { instance->player.render(target, count); }

void App::soundTask(void* app) {
    Player& player = static_cast<App*>(app)->player;
    for (;;) {
        if (!player.fill()) delay(SOUND_WAIT_MS);
    }
}

// ---- Receiving music

void App::startReceiving() {
    news = {};
    newsAt = 0;
    player.closeCard();
    headphones.end();
    network.start(pending == Menu::Action::ChangeWifi);
}

void App::stopReceiving() {
    server.end();
    network.stop();
    player.reopenCard();
    startBluetooth();
    menu.open(Menu::Page::Main);
}

void App::updateNetwork() {
    if (pending != Menu::Action::None && display.isDone() && viewedAt) {
        if (pending == Menu::Action::StopReceiving) stopReceiving();
        else startReceiving();
        pending = Menu::Action::None;
        display.wake();
    }

    network.update();
    const HomeNetwork::State state = network.state();
    if (state == HomeNetwork::State::Connected) server.begin();
    else server.end();

    if (state == lastNetwork) return;
    if (state == HomeNetwork::State::Setup && lastNetwork == HomeNetwork::State::Connecting) {
        notify("No me pude conectar");
    }
    lastNetwork = state;
    display.wake();
}

// ---- Power

void App::updatePower() {
    power.update();
    const Battery& battery = power.battery();
    if (battery.isEmpty()) turnOff("Sin batería");
    if (battery.isLow() && !hasWarnedBattery) notify("Queda poca batería");
    hasWarnedBattery = battery.isLow();

    const bool isReceiving = newsAt && millis() - newsAt < NEWS_STAY_MS;
    const Player::State state = player.state();
    if (state == Player::State::Playing || state == Player::State::Waiting || isReceiving) usedAt = millis();
    if (millis() - usedAt >= TURN_OFF_AFTER_MS) turnOff("Apagando…");
}

void App::turnOff(const std::string& message) {
    player.pause();
    savedPlace.save();
    savedVolume.save();

    View goodbye;
    goodbye.kind = View::Kind::Message;
    goodbye.heading = "Retroducer";
    goodbye.rows = {{"", message}};
    display.wake();
    display.show(goodbye);
    for (display.update(false); !display.isDone(); display.update(false)) delay(1);
    display.update(false);  // turns the light on
    const uint32_t shownAt = millis();

    server.end();
    network.stop();
    player.closeCard();
    headphones.end();
    SdCard::end();
    while (millis() - shownAt < SHOW_GOODBYE_MS) delay(10);
    display.turnOff();
    Power::turnOff();
}

// ---- Screen

void App::updateScreen() {
    if (!viewedAt || millis() - viewedAt >= VIEW_EVERY_MS) {
        if (network.state() == HomeNetwork::State::Connected) {
            api.readNews(news);
            if (news.isReceiving) newsAt = millis() | 1;
        }
        menu.setBattery(power.battery().level());
        menu.setHasMusic(player.state() != Player::State::Stopped);
        if (menu.page() == Menu::Page::Headphones) {
            offered = headphones.found();
            menu.setHeadphones(headphoneList());
        }
        if (display.isOn()) display.show(view());
        viewedAt = millis() | 1;
    }

    // The password of its own network has to stay in sight while it is typed on the phone
    const bool canSleep = network.state() != HomeNetwork::State::Setup && pending == Menu::Action::None;
    if (!display.update(canSleep)) return;
    // With the screen off the wheel has to be the volume, not a list that cannot be seen
    if (menu.page() != Menu::Page::Receiving && player.state() != Player::State::Stopped) {
        menu.open(Menu::Page::Playing);
    }
}

void App::notify(const std::string& text) {
    notice = text;
    noticeAt = millis();
    viewedAt = 0;
    display.wake();
}

View App::view() {
    View view;
    if (menu.page() == Menu::Page::Playing) playing.show(view, millis());
    else if (menu.page() == Menu::Page::Receiving) showReceiving(view);
    else menu.show(view);

    if (millis() - noticeAt >= SHOW_NOTICE_MS) notice.clear();
    view.notice = notice;
    return view;
}

void App::showReceiving(View& view) {
    using Phase = ReceivingScreen::Phase;
    ReceivingScreen screen;
    screen.network = network.homeName();
    if (pending == Menu::Action::None) {
        switch (network.state()) {
            case HomeNetwork::State::Off: break;
            case HomeNetwork::State::Connecting: screen.phase = Phase::Connecting; break;
            case HomeNetwork::State::Setup:
                screen.phase = Phase::Setup;
                screen.network = network.setupName();
                screen.password = network.setupPassword();
                break;
            case HomeNetwork::State::Connected:
                screen.phase = Phase::Ready;
                screen.isReceiving = newsAt && millis() - newsAt < NEWS_STAY_MS;
                screen.lastAlbum = news.lastAlbum;
                break;
        }
    }
    screen.show(view);
}

Menu::HeadphoneList App::headphoneList() const {
    Menu::HeadphoneList list;
    const Headphones::State state = headphones.state();
    list.isSearching = state == Headphones::State::Searching;
    if (state == Headphones::State::Connected) list.connectedTo = headphones.device().name;
    for (const Headphones::Device& device : offered) list.names.push_back(device.name);
    return list;
}
