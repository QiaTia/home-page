import db from '../../config/db.js';
import { azureConfig, fallbackVoiceList } from '../../config/index.js';
import Service from '../Service.js';

const { key, region } = azureConfig;

export class AzureService extends Service {
  static token = { exp: 0, value: '' };

  static voiceCache = { list: [], exp: 0 };

  /** 获取访问令牌 */
  static async refToken() {
    const response = await fetch(`https://${region}.api.cognitive.microsoft.com/sts/v1.0/issuetoken`, {
      method: 'POST',
      headers: { 'Ocp-Apim-Subscription-Key': key },
    });
    if (!response.ok) throw new Error(`Azure 令牌获取失败: ${response.status}`);
    const value = await response.text();
    let exp = 0;
    try {
      exp = JSON.parse(Buffer.from(value.split('.')[1], 'base64').toString('utf8')).exp * 1e3 - 1e4;
    } catch {
      exp = Date.now() + 8 * 60 * 1000;
    }
    this.token = { exp, value };
    return value;
  }

  static async getToken() {
    if (!this.token.value || Date.now() > this.token.exp) return this.refToken();
    return this.token.value;
  }

  /** 发音人列表：优先读库，数据库不可用时回退到内置列表 */
  static async getVoiceList() {
    if (this.voiceCache.list.length && Date.now() < this.voiceCache.exp) {
      return this.voiceCache.list;
    }
    let list;
    try {
      list = await db.query('SELECT * FROM `speech_name_list` LIMIT 99;');
    } catch {
      list = [];
    }
    if (!Array.isArray(list) || list.length === 0) list = fallbackVoiceList;
    this.voiceCache = { list, exp: Date.now() + 864e5 };
    return list;
  }

  /**
   * 文本转语音
   * @param {string} str 文本内容
   * @param {string|number} spr 发音人 id
   * @param {boolean} isParam 为 true 时只返回请求参数，不请求音频
   */
  static async tex2Voice(str, spr = '0', isParam = false) {
    const voiceList = await this.getVoiceList();
    const voice = voiceList.find((item) => String(item.id) === String(spr)) || voiceList[0];
    const escaped = String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
    const xml = `<speak version='1.0' xml:lang='zh-cn'><voice name='${voice.name}'>${escaped}</voice></speak>`;
    const headers = {
      Authorization: `Bearer ${await this.getToken()}`,
      'Content-Type': 'application/ssml+xml',
      'X-Microsoft-OutputFormat': 'riff-24khz-16bit-mono-pcm',
      'User-Agent': 'tia-main-api',
    };
    const url = `https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`;
    if (isParam) return { body: xml, headers, url, voice };

    const response = await fetch(url, { method: 'POST', body: xml, headers });
    if (!response.ok) throw new Error(`Azure TTS 请求失败: ${response.status}`);
    return Buffer.from(await response.arrayBuffer());
  }

  /**
   * 语音识别（WAV）
   * @param {Buffer} buffer 音频内容
   * @param {string} lang 语言
   */
  static async voice2Tex(buffer, lang = 'en-US') {
    const url = `https://${region}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=${encodeURIComponent(lang)}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': key,
        'Content-Type': 'audio/wav; codecs=audio/pcm; samplerate=16000',
        Accept: 'application/json',
      },
      body: buffer,
    });
    const text = await response.text();
    if (!response.ok) throw new Error(`Azure STT 请求失败: ${response.status} ${text.slice(0, 200)}`);
    const result = JSON.parse(text);
    if (result.RecognitionStatus === 'Success') return result.DisplayText;
    throw new Error(result.RecognitionStatus || '语音识别失败');
  }
}

export default AzureService;
