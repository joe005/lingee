/* 原型仅读取文件目录，演示检查与适配分支，不解析配置正文或执行真实转换。 */
async function archivePaths(file){
  const tail=new DataView(await file.slice(-65557).arrayBuffer());
  for(let offset=tail.byteLength-22;offset>=0;offset--){
    if(tail.getUint32(offset,true)!==0x06054b50)continue;
    if(offset+22+tail.getUint16(offset+20,true)!==tail.byteLength)continue;
    const count=tail.getUint16(offset+10,true);
    const size=tail.getUint32(offset+12,true);
    const start=tail.getUint32(offset+16,true);
    if(!count||count===65535||size>2097152||start+size>file.size-tail.byteLength+offset)break;
    const directory=new DataView(await file.slice(start,start+size).arrayBuffer());
    const paths=[];
    let cursor=0;
    for(let index=0;index<count;index++){
      if(cursor+46>directory.byteLength||directory.getUint32(cursor,true)!==0x02014b50)throw new Error('无法读取 ZIP 文件，请检查文件格式或重新选择');
      const nameLength=directory.getUint16(cursor+28,true);
      const end=cursor+46+nameLength;
      const next=end+directory.getUint16(cursor+30,true)+directory.getUint16(cursor+32,true);
      if(next>directory.byteLength)throw new Error('无法读取 ZIP 文件，请检查文件格式或重新选择');
      paths.push(new TextDecoder().decode(new Uint8Array(directory.buffer,cursor+46,nameLength)));
      cursor=next;
    }
    return paths;
  }
  throw new Error('无法读取 ZIP 文件，请检查文件格式或重新选择');
}

const ALLOWED_EXPERT_EXT = /\.(?:json|md|txt|ya?ml|png|jpe?g|webp|svg|py|[cm]?js|ts|java|go|sh|ps1|bat|cmd|html|csv|xlsx|xml|toml)$/i;
const ALLOWED_EXTENSIONLESS = /^(?:license|licence|copying|notice|readme|authors|contributors|changelog|install|todo|makefile|gnumakefile|dockerfile)$/i;
const ALLOWED_TEAM_FIXED = new Set(['manifest.json','domain-pack.json','members.lock.json','spec.json','policy.json','stage-pool.json','capability-bindings.json']);

function isUnsupportedFile(path,kind){
  const name=path.split('/').pop();
  if(kind==='team'){
    if(ALLOWED_TEAM_FIXED.has(path))return false;
    if(path.startsWith('sop/')&&/\.(?:json|md|txt|ya?ml)$/i.test(name))return false;
    return !/\.(?:md|markdown|txt|ya?ml|json|toml)$/i.test(name);
  }
  if(!name.includes('.'))return !ALLOWED_EXTENSIONLESS.test(name);
  return !ALLOWED_EXPERT_EXT.test(name);
}

async function previewAssetImport(item,kind){
  const paths=item.file?await archivePaths(item.file):item.paths||[];
  const entries=paths.filter(path=>!path.endsWith('/')&&!path.startsWith('__MACOSX/')&&!/(?:^|\/)(?:\.ds_store|thumbs\.db|\.git(?:\/|$))/i.test(path));
  if(entries.some(path=>path.startsWith('/')||path.includes('\\')||path.split('/').includes('..'))){
    return {status:'blocked',summary:'文件路径不符合要求',issues:['存在无法导入的文件路径，请检查来源文件']};
  }
  const skippedFiles=entries.filter(path=>isUnsupportedFile(path,kind));
  const keptEntries=entries.filter(path=>!isUnsupportedFile(path,kind));
  const names=new Set(keptEntries.map(path=>path.split('/').pop()));
  const expected=kind==='team'?'domain-pack.json':'expert-definition.json';
  const opposite=kind==='team'?'expert-definition.json':'domain-pack.json';
  // 外部资产的角色和提示词文件经常使用自定义名称，不能以灵基固定文件名作为适配前提。
  const materials=keptEntries.filter(path=>{
    const name=path.split('/').pop();
    const supported=/\.(md|markdown|txt|ya?ml|json|toml)$/i.test(name);
    return supported
      && !/^(?:readme|changelog|license|licence|notice|package(?:-lock)?|tsconfig)(?:\.[^.]+)*$/i.test(name)
      && !['expert-definition.json','domain-pack.json','manifest.json','members.lock.json','spec.json','policy.json'].includes(name.toLowerCase());
  });
  if(!names.has(expected)&&names.has(opposite)&&!materials.length){
    return {status:'blocked',summary:'资产类型不匹配',issues:[kind==='team'?'请选择智能体团队配置，或到智能体列表导入':'请选择智能体配置，或到智能体团队列表导入']};
  }
  const skippedChange=skippedFiles.length
    ? {
        title:'不支持文件',
        before:skippedFiles.slice(0,2).map(p=>p.split('/').pop()).join('、')+(skippedFiles.length>2?' 等 '+skippedFiles.length+' 个文件':''),
        after:'自动剔除并告知未带入清单',
      }
    : null;
  if(names.has(expected)){
    const missing=kind==='team'?['spec.json','policy.json'].filter(name=>!names.has(name)):[];
    if(missing.length)return {status:'blocked',summary:'缺少必要配置',issues:missing.map(name=>'缺少 '+name)};
    if(skippedChange)return {status:'adapt',changes:[skippedChange],skippedFiles};
    return {status:'ready'};
  }
  const external=kind==='team'
    ? ['team.yaml','team.yml','team.json'].find(name=>names.has(name))
    : ['AGENT.md','AGENTS.md','agent.md','agent.yaml','agent.yml','agent.json'].find(name=>names.has(name));
  if(!external&&!materials.length)return {status:'blocked',summary:'未找到可适配的配置材料',issues:['包内缺少角色、提示词或配置文件']};
  const source=external||(materials.length===1?materials[0].split('/').pop():materials.length+' 个角色与配置文件');
  const changes=[
    {title:'配置格式',before:source,after:expected},
    {title:'必填元数据',before:'缺少规范编号、中英文名等字段',after:'补齐默认值并在对话中确认'},
    {title:'资源目录',before:'来源目录与相对路径',after:'灵基目录结构与资源引用'},
  ];
  if(skippedChange)changes.push(skippedChange);
  if(kind==='team')changes.push({title:'成员引用',before:'来源团队的成员配置',after:'核对本机已安装成员（缺失成员需先逐个导入）'});
  return {status:'adapt',changes,skippedFiles};
}

export { previewAssetImport };
