import { $ } from '../../core/dom.js';
import { toast } from '../../core/toast.js';
import { isPersonalAssets } from '../collab/expert-market.js';
import { savePersonalAsset } from './asset-creation.js';
import { renderExpertChips } from './chips.js';
import { EXPERTS, MY_EXPERTS } from './data.js';
import { assetOwnerKey, layerOf, layerVisible } from './layers.js';
import { TEAMS } from './store.js';
import { previewAssetImport } from './asset-import-preview.js';

export function initAssetImport() {
  const dialog=$('#assetImportDialog');
  const form=$('#assetImportForm');
  const fileInput=$('#assetImportFile');
  const folderInput=$('#assetImportFolder');
  const chooseZip=$('#assetImportChooseZip');
  const chooseFolder=$('#assetImportChooseFolder');
  const source=$('#assetImportSource');
  const dropZone=$('#assetImportDrop');
  const sourceChoices=$('#assetImportSources');
  const selection=$('#assetImportSelection');
  const sourceType=$('#assetImportType');
  const remove=$('#assetImportRemove');
  const error=$('#assetImportError');
  const confirm=$('#assetImportConfirm');
  const back=$('#assetImportBack');
  const review=$('#assetImportReview');
  const requirements=$('#assetImportRequirements');
  const progress=$('#assetImportProgress');
  const changes=$('#assetImportChanges');
  const reviewTitle=$('#assetImportReviewTitle');
  const summary=$('#assetImportReviewSummary');
  let trigger,kind,ownerId,selected,phase='selected',inspection;

  const busy=()=>phase==='checking';

  const close=()=>dialog.close();
  $('#assetImportCancel').addEventListener('click',close);
  $('#assetImportClose').addEventListener('click',close);
  dialog.addEventListener('close',()=>{
    dropZone.classList.remove('is-dragging');
    showSelection(null);
    trigger?.focus({preventScroll:true});
  });

  for(const button of document.querySelectorAll('#view-collab [data-asset-import]')){
    button.addEventListener('click',()=>{
      kind=button.dataset.assetImport;
      if(!isPersonalAssets(kind))return;
      trigger=button;
      ownerId=assetOwnerKey();
      form.reset();
      showSelection(null);
      $('#assetImportTitle').textContent=kind==='team'?'导入开发智能体团队':'导入开发智能体';
      dialog.showModal();
      chooseFolder.focus();
    });
  }

  function showSelection(item,message=''){
    selected=item;
    phase='selected';
    inspection=null;
    review.hidden=true;
    review.setAttribute('aria-busy','false');
    requirements.hidden=false;
    progress.hidden=true;
    changes.replaceChildren();
    back.hidden=true;
    remove.disabled=false;
    confirm.textContent='导入';
    selection.hidden=!item;
    sourceChoices.hidden=!!item;
    dropZone.classList.toggle('has-selection',!!item);
    source.textContent=item?.label||'';
    sourceType.textContent=item?.type||'';
    error.textContent=message;
    confirm.disabled=!item?.name;
  }

  back.addEventListener('click',()=>{showSelection(selected);confirm.focus();});

  function showReview(tone,title,description,rows=[]){
    requirements.hidden=true;
    review.hidden=false;
    review.setAttribute('aria-busy',String(busy()));
    $('#assetImportStatus').dataset.tone=tone;
    $('#assetImportStatusIcon').textContent=tone==='success'?'✓':tone==='checking'?'…':'!';
    reviewTitle.textContent=title;
    summary.textContent=description;
    progress.hidden=!busy();
    remove.disabled=busy();
    back.hidden=busy();
    changes.replaceChildren(...rows.map(row=>{
      const li=document.createElement('li');
      const label=document.createElement('strong');
      label.textContent=typeof row==='string'?row:row.title;
      if(typeof row==='string')li.className='asset-import-issue';
      li.append(label);
      if(typeof row!=='string'){
        const pair=document.createElement('div');
        pair.className='asset-import-change-pair';
        for(const text of [row.before,'→',row.after]){
          const span=document.createElement('span');
          span.textContent=text;
          pair.append(span);
        }
        li.append(pair);
      }
      return li;
    }));
    if(!busy())reviewTitle.focus({preventScroll:true});
  }

  function accountValid(){
    if(ownerId===assetOwnerKey()&&isPersonalAssets(kind))return true;
    error.textContent='当前账号或页面已切换，请重新打开导入';
    confirm.disabled=true;
    return false;
  }

  function selectZip(file){
    const isZip=/\.zip$/i.test(file.name);
    const name=isZip?file.name.replace(/\.zip$/i,'').trim().slice(0,80):'';
    const message=!isZip?'请选择 .zip 文件':!name?'请使用带名称的 ZIP 文件':'';
    showSelection({label:file.name,type:isZip?'ZIP 文件':'文件',name,file},message);
    (name?confirm:remove).focus();
  }

  remove.addEventListener('click',()=>{showSelection(null);chooseFolder.focus();});
  chooseZip.addEventListener('click',()=>fileInput.click());
  chooseFolder.addEventListener('click',()=>folderInput.click());
  fileInput.addEventListener('change',()=>{
    const file=fileInput.files[0];
    if(!file)return;
    fileInput.value='';
    selectZip(file);
  });
  folderInput.addEventListener('change',()=>{
    const files=Array.from(folderInput.files);
    const file=files[0];
    if(!file)return;
    const [folder,entry]=file.webkitRelativePath?.split('/')||[];
    folderInput.value='';
    if(!folder||!entry){
      showSelection({label:folder||file.name,type:'文件夹'},'无法读取文件夹，请重新选择');
      remove.focus();
      return;
    }
    showSelection({label:folder,type:'文件夹',name:folder.trim().slice(0,80),paths:files.map(entry=>entry.webkitRelativePath)});
    confirm.focus();
  });
  dropZone.addEventListener('dragover',event=>{
    if(busy())return;
    if(!Array.from(event.dataTransfer.types).includes('Files'))return;
    event.preventDefault();
    event.dataTransfer.dropEffect='copy';
    dropZone.classList.add('is-dragging');
  });
  dropZone.addEventListener('dragleave',event=>{
    if(!dropZone.contains(event.relatedTarget))dropZone.classList.remove('is-dragging');
  });
  dropZone.addEventListener('drop',event=>{
    event.preventDefault();
    if(busy())return;
    dropZone.classList.remove('is-dragging');
    const files=event.dataTransfer.files;
    if(files.length!==1){
      showSelection(null,'请拖入一个 ZIP 文件');
      chooseZip.focus();
      return;
    }
    selectZip(files[0]);
  });

  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(confirm.disabled)return;
    const item=selected;
    error.textContent='';
    if(!accountValid())return;
    const current=kind==='team'?TEAMS:MY_EXPERTS;
    if(current.some(asset=>asset.ownerId===ownerId&&asset.name===item.name)){
      error.textContent='个人开发中已有同名资产，请另选文件或文件夹';
      return;
    }
    if(phase==='selected'){
      phase='checking';
      confirm.disabled=true;
      confirm.textContent='检查中…';
      showReview('checking','正在检查','配置格式、资源与关联关系');
      try{
        const [result]=await Promise.all([previewAssetImport(item,kind),new Promise(resolve=>setTimeout(resolve,500))]);
        if(selected!==item||!dialog.open)return;
        phase='checked';
        if(!accountValid()){
          showReview('danger','无法继续导入','当前账号或页面已切换');
          return;
        }
        inspection=result;
        if(result.status==='blocked'){
          phase='blocked';
          showReview('danger','无法导入',result.summary,result.issues);
          confirm.textContent='导入';
          return;
        }
        if(result.status==='adapt'){
          phase='adapt';
          showReview('warning','需要适配',result.changes.length+' 项配置待调整',result.changes);
          confirm.textContent='调整并导入';
          confirm.disabled=false;
          return;
        }
        phase='ready';
      }catch(_){
        if(selected!==item||!dialog.open)return;
        showSelection(item,'无法读取 ZIP 文件，请检查文件格式或重新选择');
        remove.focus();
        return;
      }
    }
    if(phase==='adapt'){
      const detail={kind,name:item.name,ownerId,source:{label:item.label,type:item.type},changes:inspection.changes,skippedFiles:inspection.skippedFiles||[]};
      dialog.close();
      document.dispatchEvent(new CustomEvent('lingee:asset-import-chat',{detail}));
      return;
    }
    if(phase!=='ready'||!accountValid())return;
    // 原型按来源名称生成草稿，团队使用当前可见的示例成员。
    const members=kind==='team'
      ? EXPERTS.filter(asset=>layerOf('expert',asset)==='builtin'&&layerVisible('expert',asset))
        .slice(0,2).map(asset=>asset.id)
      : [];
    const result=savePersonalAsset({kind,name:item.name,desc:'',modes:['需求'],members});
    if(!result.ok){
      error.textContent=result.message;
      confirm.disabled=false;
      confirm.textContent='重试导入';
      showReview('danger','导入失败',result.message,inspection?.changes||[]);
      return;
    }
    const panel=trigger.closest('.cv-panel');
    const search=panel.querySelector('.asset-search input');
    search.value='';
    search.dispatchEvent(new Event('input',{bubbles:true}));
    panel.querySelector('[data-layer="all"]').click();
    renderExpertChips();
    dialog.close();
    toast('已导入到个人开发','success');
  });
}
