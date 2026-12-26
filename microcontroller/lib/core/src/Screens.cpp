#include "Screens.h"

void PlayingScreen::showVolume(uint32_t nowMs) {
    volumeAt = nowMs;
    isVolumeShown = true;
}

void PlayingScreen::show(View& view, uint32_t nowMs) {
    const Track track = player.track();
    if (track.path != path) {
        // The track only knows its folder: .../music/<folder>/001.flac
        const size_t end = track.path.rfind('/');
        const size_t start = end == std::string::npos || !end ? std::string::npos : track.path.rfind('/', end - 1);
        const int position = start == std::string::npos ? -1 : library.find(track.path.substr(start + 1, end - start - 1));
        album = position < 0 ? "" : library.albums()[position].title;
        path = track.path;
    }
    view.kind = View::Kind::Playing;
    if (isVolumeShown && nowMs - volumeAt >= VOLUME_MS) isVolumeShown = false;
    if (isVolumeShown) view.volume = player.volume().get() * 100 / Volume::MAX;

    const Player::State state = player.state();
    if (state == Player::State::Stopped) {
        view.title = "Nada";
        return;
    }
    const Player::Place place = player.place();
    view.heading = album;
    view.title = track.title;
    view.artist = track.artist;
    view.place = std::to_string(place.number) + " de " + std::to_string(place.total);
    view.second = player.second();
    view.seconds = track.seconds;
    if (state == Player::State::Paused) view.status = "En pausa";
    if (state == Player::State::Waiting) view.status = "Buscando auriculares";
}

void ReceivingScreen::show(View& view) const {
    view.kind = View::Kind::Message;
    view.heading = "Recibir música";
    view.hint = "Mantené apretado para salir";
    switch (phase) {
        case Phase::Changing:
            view.rows = {{"", "Un momento…"}};
            view.hint.clear();
            break;
        case Phase::Connecting:
            view.rows = {{"Conectando a", network}};
            break;
        case Phase::Setup:
            view.rows = {{"Red", network}, {"Contraseña", password}};
            view.hint = "Conectate con el celular";
            break;
        case Phase::Ready:
            view.rows = {{"Conectado a " + network, isReceiving ? "Recibiendo…" : "Mandá música desde la web"}};
            if (!lastAlbum.empty()) view.rows.push_back({"Último en llegar", lastAlbum});
            break;
    }
}
