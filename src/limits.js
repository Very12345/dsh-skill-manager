// Shared by source readers and the browser so previews agree on supported sizes.
export const LIMITS={files:25000,total:256*1024*1024,file:64*1024*1024,skill:1024*1024,archive:64*1024*1024,request:96*1024*1024};
export const mib=bytes=>Math.ceil(bytes/1024/1024)+' MiB';
