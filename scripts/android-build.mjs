import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
const args = new Set(process.argv.slice(2));
const localFirebase = args.has('--firebase');
const env = {...process.env};
for (const key of Object.keys(env)) if (
  /^EXPO_PUBLIC_FIREBASE_|^EXPO_PUBLIC_BIZBIZE_|^BIZBIZE_|^EAS_PROJECT_ID$/.test(key)
) delete env[key];
Object.assign(env,{
  EXPO_NO_DOTENV:'1',
  BIZBIZE_ANDROID_BUILD:'1',BIZBIZE_IOS_CHAT_PUSH:'false',
  EXPO_PUBLIC_FIREBASE_PRODUCT:'spark-notes',
  EXPO_PUBLIC_FIREBASE_USE_EMULATORS:localFirebase?'1':'0',
  EXPO_PUBLIC_FIREBASE_EMULATOR_HOST:'10.0.2.2',
  EXPO_PUBLIC_FIREBASE_VOICE_NOTES:'1',
  EXPO_PUBLIC_FIREBASE_EXTENDED_VOICE_NOTES:'1',
  EXPO_PUBLIC_FIREBASE_PRIVATE_PHOTOS:'1',
  EXPO_PUBLIC_FIREBASE_CHAT_REACTIONS:'1',
  EXPO_PUBLIC_FIREBASE_CHAT_MUTATIONS:'1',
  EXPO_PUBLIC_BIZBIZE_DELIVERY_RECEIPTS:'1',
  EXPO_PUBLIC_BIZBIZE_PAIR_PROFILE:'1',
  EXPO_PUBLIC_BIZBIZE_SPARK_PRESENCE:'1',
  EXPO_PUBLIC_BIZBIZE_PHOTO_CAPTION:'1',
});
function run(argv) {
  const r=spawnSync(process.execPath,[resolve('node_modules/expo/bin/cli'),...argv],{env,stdio:'inherit'});
  if(r.status!==0) process.exit(r.status??1);
}
if(args.has('--export'))run(['export','--platform','android']);
else {
  // Generate Android only. The generated directory is gitignored by CNG and regenerated for each mode.
  run(['prebuild','--platform','android','--clean','--no-install']);
  if (args.has('--assemble')) {
    const gradle=process.platform==='win32'?'gradlew.bat':'./gradlew';
    const result=spawnSync(gradle,[':app:assembleRelease','-PreactNativeArchitectures=x86_64,arm64-v8a','--no-daemon'], {
      env,cwd:resolve('android'),stdio:'inherit',shell:process.platform==='win32'
    });
    if(result.status!==0)process.exit(result.status??1);
  } else if(!args.has('--prebuild'))run(['run:android','--variant','release','--no-bundler']);
}
