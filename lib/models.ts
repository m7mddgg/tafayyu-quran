export type Surah = {number:number; name:string; englishName:string; numberOfAyahs:number; revelationType:string};
export type Ayah = {number:number; numberInSurah:number; surah:Surah; text:string; page:number; tafsir?:string; translation?:string; audio?:string};
export type Prayer = {date:{readable:string; hijri:{weekday:{ar:string};day:string;month:{ar:string};year:string}};timings:Record<string,string>};
export type Word = {original:string; normalized:string; ayahNumber:number; ayahNumberInSurah:number; surah:Surah; match:boolean; isHint:boolean; isWrong?:boolean};
export type Adhkar = {category:string; array:{id:number; count:number; text:string; audio:string}[]};
export type Fatwa = {question:string; answer:string; title?:string; source?:string; reference?:string};
export type Bookmark = {type:'ayah'|'fatwa'; data:Partial<Ayah & Fatwa>};
export type InstallEvent = Event & {prompt():Promise<void>; userChoice:Promise<{outcome:string}>};
export interface Recognition {
  start():void; stop():void; abort():void;
  continuous:boolean; interimResults:boolean; lang:string; maxAlternatives:number;
  onstart:()=>void; onend:()=>void;
  onerror:(event:{error:string})=>void;
  onresult:(event:{resultIndex:number;results:SpeechRecognitionResultList})=>void;
}
declare global {
  interface Window {
    SpeechRecognition?: new()=>Recognition;
    webkitSpeechRecognition?: new()=>Recognition;
  }
}
