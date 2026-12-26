#include "Upload.h"

#include <sys/stat.h>
#include <unistd.h>

Upload::Upload(const Library& library, const std::string& folder, const std::string& name) {
    if (!Library::isSafeName(folder) || !Library::isSafeName(name)) return;
    const std::string folderPath = library.pathOf(folder);
    mkdir(folderPath.substr(0, folderPath.rfind('/')).c_str(), 0777);
    mkdir(folderPath.c_str(), 0777);
    path = folderPath + "/" + name;
    temporaryPath = folderPath + "/upload.tmp";
    file = fopen(temporaryPath.c_str(), "wb");
}

Upload::~Upload() {
    if (!file) return;
    fclose(file);
    unlink(temporaryPath.c_str());
}

bool Upload::write(const uint8_t* data, size_t length) {
    return file && fwrite(data, 1, length, file) == length;
}

bool Upload::finish() {
    if (!file) return false;
    const bool written = fclose(file) == 0;
    file = nullptr;
    unlink(path.c_str());  // the card's file system does not replace files when renaming
    if (written && rename(temporaryPath.c_str(), path.c_str()) == 0) return true;
    unlink(temporaryPath.c_str());
    return false;
}
