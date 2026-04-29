#include <jni.h>
#include "revrag-ai-embed-react-native.h"

extern "C"
JNIEXPORT jdouble JNICALL
Java_com_revragai_embedreactnative_EmbedReactNativeModule_nativeMultiply(JNIEnv *env, jclass type, jdouble a, jdouble b) {
    return revragai_embedreactnative::multiply(a, b);
}
