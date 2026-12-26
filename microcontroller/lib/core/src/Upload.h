#pragma once

#include <cstddef>
#include <cstdint>
#include <cstdio>
#include <string>

#include "Library.h"

/**
 * A file that is arriving. It is written under a temporary name and only takes its real one
 * in finish(), so a transfer that is cut never leaves half a file that looks complete.
 */
class Upload {
public:
    /** Check isOpen() afterwards: it fails if a name is not valid or the card does not answer. */
    Upload(const Library& library, const std::string& folder, const std::string& name);
    ~Upload();
    Upload(const Upload&) = delete;
    Upload& operator=(const Upload&) = delete;

    bool isOpen() const { return file; }
    bool write(const uint8_t* data, size_t length);
    bool finish();

private:
    std::string path;
    std::string temporaryPath;
    FILE* file = nullptr;
};
