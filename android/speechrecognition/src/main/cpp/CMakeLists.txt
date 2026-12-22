cmake_minimum_required(VERSION 3.22.1)
project(speechrecognition)

set(CMAKE_CXX_STANDARD 17)

# AGP Debug uses -O0. Unoptimized Whisper/ggml can sit on a phone for many minutes.
set(CMAKE_C_FLAGS_DEBUG "${CMAKE_C_FLAGS_DEBUG} -O3 -DNDEBUG")
set(CMAKE_CXX_FLAGS_DEBUG "${CMAKE_CXX_FLAGS_DEBUG} -O3 -DNDEBUG")

set(BUILD_SHARED_LIBS OFF CACHE BOOL "" FORCE)
set(GGML_NATIVE OFF CACHE BOOL "" FORCE)
set(GGML_OPENMP OFF CACHE BOOL "" FORCE)
set(GGML_CUDA OFF CACHE BOOL "" FORCE)
set(GGML_METAL OFF CACHE BOOL "" FORCE)
set(GGML_BLAS OFF CACHE BOOL "" FORCE)
set(GGML_VULKAN OFF CACHE BOOL "" FORCE)
set(WHISPER_BUILD_EXAMPLES OFF CACHE BOOL "" FORCE)
set(WHISPER_BUILD_TESTS OFF CACHE BOOL "" FORCE)
set(WHISPER_BUILD_SERVER OFF CACHE BOOL "" FORCE)

include(FetchContent)

FetchContent_Declare(
  whispercpp
  GIT_REPOSITORY https://github.com/ggml-org/whisper.cpp.git
  GIT_TAG v1.9.6
  GIT_SHALLOW TRUE
)

FetchContent_GetProperties(whispercpp)
if(NOT whispercpp_POPULATED)
  FetchContent_Populate(whispercpp)
endif()

set(WHISPER_SRC "${whispercpp_SOURCE_DIR}")

FetchContent_Declare(ggml SOURCE_DIR "${WHISPER_SRC}/ggml")
FetchContent_MakeAvailable(ggml)

add_library(speechrecognition SHARED
  speechrecognition.cpp
  "${WHISPER_SRC}/src/whisper.cpp"
  "${WHISPER_SRC}/src/aneforge/whisper-aneforge.cpp"
)

target_compile_definitions(speechrecognition PUBLIC GGML_USE_CPU)
target_compile_definitions(speechrecognition PRIVATE WHISPER_VERSION="1.9.6")

target_include_directories(speechrecognition PRIVATE
  "${WHISPER_SRC}"
  "${WHISPER_SRC}/src"
  "${WHISPER_SRC}/src/aneforge"
  "${WHISPER_SRC}/include"
  "${WHISPER_SRC}/ggml/include"
  "${WHISPER_SRC}/ggml/src"
)

find_library(LOG_LIB log)
target_link_libraries(speechrecognition ${LOG_LIB} android ggml)
