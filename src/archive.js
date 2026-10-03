import {inflateRawSync} from 'node:zlib';
import {zipSync} from 'fflate';
import {LIMITS,safeRelative} from './files.js';
import {mib} from './limits.js';
const table=Array.from({length:256},(_,value)=>{for(let i=0;i<8;i++)value=value&1?0xedb88320^(value>>>1):value>>>1;return value>>>0;});
export const crc=bytes=>{let value=0xffffffff;for(const byte of bytes)value=table[(value^byte)&255]^(value>>>8);return (value^0xffffffff)>>>0;};
export function readZip(bytes){
 if(bytes.length>LIMITS.archive)throw new Error('ZIP 超过 '+mib(LIMITS.archive)+' 限制');
 let end=-1;for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--)if(bytes.readUInt32LE(i)===0x06054b50&&i+22+bytes.readUInt16LE(i+20)===bytes.length){end=i;break;}
 if(end<0)throw new Error('ZIP 文件损坏');
 const count=bytes.readUInt16LE(end+10),size=bytes.readUInt32LE(end+12),offset=bytes.readUInt32LE(end+16);
 if(bytes.readUInt16LE(end+4)||bytes.readUInt16LE(end+6)||count===65535||count>LIMITS.files||offset+size>end)throw new Error('不支持分卷、ZIP64 或过多文件的压缩包');
 let cursor=offset,total=0;const result=new Map(),names=new Set();
 for(let i=0;i<count;i++){
  if(cursor+46>offset+size||bytes.readUInt32LE(cursor)!==0x02014b50)throw new Error('ZIP 目录损坏');
  const flags=bytes.readUInt16LE(cursor+8),method=bytes.readUInt16LE(cursor+10),expected=bytes.readUInt32LE(cursor+16),compressed=bytes.readUInt32LE(cursor+20),original=bytes.readUInt32LE(cursor+24),nameSize=bytes.readUInt16LE(cursor+28),extra=bytes.readUInt16LE(cursor+30),comment=bytes.readUInt16LE(cursor+32),attributes=bytes.readUInt32LE(cursor+38),start=bytes.readUInt32LE(cursor+42);
  if(cursor+46+nameSize+extra+comment>offset+size||flags&1||(attributes>>>16&0xf000)===0xa000)throw new Error('ZIP 加密、链接或目录数据不受支持');
  let name;try{name=new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(cursor+46,cursor+46+nameSize));}catch{throw new Error('请使用 UTF-8 文件名重新压缩');}
  cursor+=46+nameSize+extra+comment;
  if(name.endsWith('/')){safeRelative(name.slice(0,-1));continue;}
  name=safeRelative(name);const key=name.toLowerCase();if(names.has(key))throw new Error('ZIP 存在重名文件');names.add(key);
 if(original>LIMITS.file)throw new Error('ZIP 单文件超过 '+mib(LIMITS.file)+' 限制：'+name);
 if((total+=original)>LIMITS.total)throw new Error('ZIP 解压总量超过 '+mib(LIMITS.total)+' 限制，读取到：'+name);
  if(start+30>offset||bytes.readUInt32LE(start)!==0x04034b50)throw new Error('ZIP 文件头损坏');
  const body=start+30+bytes.readUInt16LE(start+26)+bytes.readUInt16LE(start+28);if(body+compressed>offset)throw new Error('ZIP 文件内容损坏');
  const input=bytes.subarray(body,body+compressed),output=method===0?Buffer.from(input):method===8?inflateRawSync(input,{maxOutputLength:LIMITS.file}):null;
  if(!output||output.length!==original||crc(output)!==expected)throw new Error('ZIP 文件压缩方式或校验失败');result.set(name,output);
 }
 return result;
}
export const exportZip=files=>Buffer.from(zipSync(Object.fromEntries([...files].map(([name,bytes])=>[safeRelative(name),new Uint8Array(bytes)])),{level:6}));
