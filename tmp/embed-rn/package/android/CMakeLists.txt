cmake_minimum_required(VERSION 3.4.1)
project(EmbedReactNative)

set (CMAKE_VERBOSE_MAKEFILE ON)
set (CMAKE_CXX_STANDARD 14)

add_library(revrag-ai-embed-react-native            SHARED
            ../cpp/revrag-ai-embed-react-native.cpp
            cpp-adapter.cpp
)

# Specifies a path to native header files.
include_directories(
            ../cpp
)
