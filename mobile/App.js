import React from 'react';
import { StyleSheet, View, Platform, ActivityIndicator, BackHandler } from 'react-native';
import { WebView } from 'react-native-webview';
import { StatusBar } from 'expo-status-bar';
import { Asset } from 'expo-asset';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as Haptics from 'expo-haptics';

/**
 * Loads the bundled billing web app (assets/web/index.html) into a WebView.
 * All web files are shipped inside the app, so it works fully offline and is
 * identical to the PWA.
 */
export default function App() {
  const [source, setSource] = React.useState(null);
  const webRef = React.useRef(null);
  const [canGoBack, setCanGoBack] = React.useState(false);

  React.useEffect(() => {
    (async () => {
      // Preferred: read the bundled HTML and serve it with a file baseUrl so
      // relative script/css/image references resolve to the bundled assets.
      try {
        const indexAsset = Asset.fromModule(require('./assets/web/index.html'));
        await indexAsset.downloadAsync();
        const localUri = indexAsset.localUri || indexAsset.uri;
        if (localUri && localUri.startsWith('file://')) {
          const html = await FileSystem.readAsStringAsync(localUri);
          const baseUrl = localUri.replace(/index\.html$/, '');
          setSource({ html: html, baseUrl: baseUrl });
          return;
        }
      } catch (e) {
        // fall through to platform fallback
      }

      if (Platform.OS === 'android') {
        // After `npx expo prebuild`, copy assets/web/* into
        // android/app/src/main/assets/web/ and this path will resolve.
        setSource({ uri: 'file:///android_asset/web/index.html' });
      } else {
        // iOS bundled resource fallback
        setSource({ uri: './assets/web/index.html' });
      }
    })();
  }, []);

  // Android hardware back button: step back inside the web app first, only
  // exit when there is nothing left to go back to.
  React.useEffect(() => {
    if (Platform.OS !== 'android') return;
    const onBack = () => {
      if (canGoBack && webRef.current) {
        webRef.current.goBack();
        return true;
      }
      return false; // let the OS exit the app
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBack);
    return () => sub.remove();
  }, [canGoBack]);

  const handleDownload = React.useCallback(async (event) => {
    const url = (event && event.nativeEvent && event.nativeEvent.downloadUrl) || '';
    if (!url) return;
    try {
      const name = (url.split('/').pop() || 'download').split('?')[0] || 'download';
      const dest = FileSystem.cacheDirectory + name;
      const res = await FileSystem.downloadAsync(url, dest);
      if (res && res.uri && (await Sharing.isAvailableAsync())) {
        await Sharing.shareAsync(res.uri);
      }
    } catch (e) {
      // fall back to letting the OS handle it
    }
  }, []);

  if (!source) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#c62828" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style="dark" backgroundColor="#f5f7fb" />
      <WebView
        ref={webRef}
        source={source}
        originWhitelist={['*']}
        allowFileAccess={true}
        allowFileAccessFromFileURLs={true}
        allowUniversalAccessFromFileURLs={true}
        allowingReadAccessToURL={source.baseUrl || 'file:///'}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        geolocationEnabled={true}
        mixedContentMode="always"
        cacheEnabled={true}
        sharedCookiesEnabled={true}
        thirdPartyCookiesEnabled={true}
        startInLoadingState={true}
        pullToRefreshEnabled={true}
        onNavigationStateChange={(nav) => setCanGoBack(!!nav.canGoBack)}
        onFileDownload={handleDownload}
        onMessage={(e) => {
          try {
            const msg = JSON.parse(e.nativeEvent.data || '{}');
            if (msg && msg.type === 'haptic') {
              const k = msg.kind || 'light';
              if (k === 'success') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              else if (k === 'warning') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
              else if (k === 'error') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
              else if (k === 'heavy') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
              else if (k === 'medium') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }
          } catch (err) {}
        }}
        injectedJavaScript={`window.__haptic=function(k){try{window.ReactNativeWebView&&window.ReactNativeWebView.postMessage(JSON.stringify({type:'haptic',kind:k||'light'}));}catch(e){}};true;`}
        style={styles.webview}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f7fb' },
  loading: { flex: 1, backgroundColor: '#f5f7fb', alignItems: 'center', justifyContent: 'center' },
  webview: { flex: 1, backgroundColor: '#f5f7fb' },
});