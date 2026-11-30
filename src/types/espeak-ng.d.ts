declare module 'espeak-ng' {
  export interface ESpeakModule {
    FS: {
      readFile(path: string): Uint8Array;
    };
  }

  export interface ESpeakOptions {
    arguments: string[];
    wasmBinary?: ArrayBuffer | Uint8Array;
    locateFile?: (path: string, prefix: string) => string;
    print?: (text: string) => void;
    printErr?: (text: string) => void;
  }

  export default function ESpeakNg(options: ESpeakOptions): Promise<ESpeakModule>;
}
