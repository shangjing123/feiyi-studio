export const sourceURL =
  'https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/9217f5db79a29953eb74d5343926648285ec7e67/qwen2.5-0.5b-instruct-q4_k_m.gguf'
export const fileSize = 491400032
export const checksum =
  '74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db'
// Per-range fingerprints from the verified GGUF avoid a second full-size allocation.
const digests = [
  '28b2136968798fdd915c64a63f7f1e0a418393447359fcd73a78aa5d67dddd47',
  '35d0c092e8fa763a8cc1f6f1a2fe8ecc68f491f1ce4b38097ea2691dcae12b0b',
  '2429ba3bdab3a3ed7db359dd9b7f8a5e150d7ad6ca849845cd8bea6dd54130bb',
  'bfadf6c4f5719b742f9860f44df7dcf9e83b3383f74ae106dc892bd34205b3bb',
  '29b25e34dd3ff2edddcc498b9640932c200cd378e63b82b37eca08575d54487d',
  '3a53fcfe9d8153b6a22ad7ddb52f31a975be32ea35f742f611bd95cdc30b2df2',
  '3b570c3482acbcc527b64f86fc815faf43adc615c06492c8205aa78d8af31bcd',
  '51e6dc0ca3715a06ea52f6c6081d0c401fc96c570ac2fec2c204bc311e9e1867',
  '25ee6b94eb5f59060720492c7d148c223f646574fff5f3c60bffcf81e9de320d',
  '22485e51840821f5f110c038f1e28b3ee3939de9d1a35e8fe60f798e6db3632d',
  '953d1ad2da541c6f149378c0c6d133b682af2b5be124a1a43b8934c24d9f29de',
  '552194d3fc1ce273eb93b6877c46a7d8e21582001dcb3dc01e1d5f8780582d59',
  '6f83d1bf4dd9d132e21e5285c0a7e5a5a5092633ec400c71524d858a0582798b',
  'eef528e3a6f4ce71ffae4ebb369377a295af35b8ff86ed5451b9943261223f71',
  '53fa45a27c117316a3f69a91dce1e318b60e4320b4a58df5606d5b99463c8834',
  '20058851ee34dcf748b2cbb5cd5877268a3d67084e8b10151b89e7849fa42892',
  '576d709f04d1731c7da962dae02b8a410387e4763306f518a63fe91cde3ddab7',
  '8d8ca2030e343d7d6f75e12ea3e0bfdda6e4fca5e1274ba9d59e8774a90d6523',
  '259228b0a1caa07b122bd88b34f00e0dcbf0796ffba4832b07c093081c823456',
  '4480bf5553037465a940c093f19d55e94e8bf7f3a3dcc04a8375104bb955ce57',
  '4eaeb95dcf4bd0e83154b1dcb364c34fc0102cd399f445a403826f36e5cab6e7',
  'b288ad9001eaaa01ca0fd088b46691640eb2e96c2a6c30015e4f744595ec719f',
  '6dd590bbb75e873aba969cca27fb37ae26e832ea68cda2c983ab87e696435c81',
  '69f85997268e2d1cb4b24340b08c1f727f1889b567772024ca7b461e61a184ef',
  '7bd7538e75d0a46d2d60949a4719a6eadb718198720dc46f64d6cdeeaaacd587',
  '2b3b2fce514a80776334d5a322510026dee3fe67df70b31cdbe3eb9cc0bbac43',
  '20dfbdd7bb8a054a504fd696cf02471ceb7b224ca90b24a869e9ebaf4521c8e2',
  'a42877a447c0eaec2ddfec736813989fd290467e4883f9b1fc4bdfd89a533eaf',
  '29597bd2848cc3adf04da2fe9800f4b771b502bb56aa3919dfa3da5ae87b4632',
  '8a47ddb4f90bfb1ea7bdde6e7cb4382947f73b637c53f5e086fa488dc8097337',
]
const block = 16 * 1024 * 1024
export const blockCount = Math.ceil(fileSize / block)
export function part(i) {
  if (!Number.isInteger(i) || i < 0 || i >= blockCount) return null
  const start = i * block,
    end = Math.min(start + block, fileSize)
  return {
    start,
    end,
    range: 'bytes=' + start + '-' + (end - 1),
    length: end - start,
    digest: digests[i],
  }
}
