    const timeline = document.getElementById('timeline');
    const composer = document.getElementById('composer');
    const text = document.getElementById('text');
    const pickImage = document.getElementById('pickImage');
    const pickAudio = document.getElementById('pickAudio');
    const pickDoc = document.getElementById('pickDoc');
    const imageInput = document.getElementById('imageInput');
    const audioInput = document.getElementById('audioInput');
    const docInput = document.getElementById('docInput');

    const fmt = (d = new Date()) => d.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'});

    text.addEventListener('input', () => {
      text.style.height = '24px';
      text.style.height = Math.min(text.scrollHeight, 140) + 'px';
    });

    pickImage.onclick = () => imageInput.click();
    pickAudio.onclick = () => audioInput.click();
    pickDoc.onclick = () => docInput.click();

    let pendingFiles = {images:[], audios:[], docs:[]};
    const gatherFiles = (list, target) => { for (const f of list) target.push(f); };
    imageInput.onchange = e => gatherFiles(e.target.files, pendingFiles.images);
    audioInput.onchange = e => gatherFiles(e.target.files, pendingFiles.audios);
    docInput.onchange   = e => gatherFiles(e.target.files, pendingFiles.docs);

    composer.addEventListener('submit', async (e) => {
      e.preventDefault();
      const message = text.value.trim();
      const hasFiles = pendingFiles.images.length || pendingFiles.audios.length || pendingFiles.docs.length;
      if(!message && !hasFiles) return;

      addMessage('user', message, pendingFiles);
      text.value = '';
      text.style.height = '24px';
      imageInput.value = audioInput.value = docInput.value = '';

      const files = pendingFiles;
      pendingFiles = {images:[], audios:[], docs:[]};

      const typing = showTyping();

      try {
        let responseText = "";

        if(files.images.length){
          const formData = new FormData();
          const msg = [{role: "user", content:message}]
          formData.append("message", msg);
          for(const f of files.images) formData.append("file", f);
          const res = await fetch("http://localhost:3000/api/chatplusimg", {
            method:"POST",
            headers:{"Content-Type":"application/json"},
            body:formData});
          const data = await res.json();
          responseText = data.result || "[Respon AI dari gambar]";

        } else if(files.audios.length){
          const formData = new FormData();
          formData.append("prompt", message);
          for(const f of files.audios) formData.append("file", f);
          const res = await fetch("http://localhost:3000/api/generate-form-audio/", {
            method:"POST",
            headers:{"Content-Type":"application/json"},
            body:formData});
          const data = await res.json();
          responseText = data.text || "[Respon AI dari audio]";

        } else if(files.docs.length){
          const formData = new FormData();
          formData.append("prompt", message);
          for(const f of files.docs) formData.append("file", f);
          const res = await fetch("http://localhost:3000/api/generate-form-document/", {method:"POST", body:formData});
          const data = await res.json();
          responseText = data.text || "[Respon AI dari dokumen]";

        } else {
          const res = await fetch("http://localhost:3000/api/chat", {
            method:"POST",
            headers:{"Content-Type":"application/json"},
            body: JSON.stringify({message: [{role: "user", content:message}]})
          });
          const data = await res.json();
          responseText = data.result || "[Respon AI]";
        }

        typing.remove();
        addMessage('ai', responseText);
      } catch(err){
        typing.remove();
        addMessage('ai', "⚠️ Error: "+err.message);
      }
    });

    function showTyping(){
      const group = document.createElement('div');
      group.className = 'group ai';
      group.innerHTML = `
        <div class="avatar ai">AI</div>
        <div>
          <div class="bubble">
            <span class="typing">
              <strong>Sedang mengetik…</strong>
              <span class="dots"><span></span><span></span><span></span></span>
            </span>
          </div>
          <div class="meta">AI • <span>${fmt()}</span></div>
        </div>`;
      timeline.appendChild(group);
      scrollToBottom();
      return group;
    }

    function addMessage(role, content = '', files = {images:[], audios:[], docs:[]}){
      const group = document.createElement('div');
      group.className = `group ${role}`;

      const avatar = document.createElement('div');
      avatar.className = `avatar ${role}`;
      avatar.textContent = role === 'ai' ? 'AI' : 'ME';

      const wrap = document.createElement('div');
      const bubble = document.createElement('div');
      bubble.className = 'bubble';
      if(content) bubble.textContent = content;

      const atts = document.createElement('div');
      atts.className = 'attachments';

      for(const file of files.images||[]){
        const url = URL.createObjectURL(file);
        const img = document.createElement('img');
        img.className = 'thumb'; img.src = url; img.alt = file.name;
        atts.appendChild(img);
      }
      for(const file of files.audios||[]){
        const url = URL.createObjectURL(file);
        const audio = document.createElement('audio');
        audio.controls = true; audio.src = url;
        atts.appendChild(audio);
      }
      for(const file of files.docs||[]){
        const url = URL.createObjectURL(file);
        const chip = document.createElement('a');
        chip.href = url; chip.download = file.name; chip.className = 'chip';
        chip.textContent = file.name;
        atts.appendChild(chip);
      }

      if(atts.childNodes.length) bubble.appendChild(atts);

      const meta = document.createElement('div');
      meta.className = 'meta';
      meta.innerHTML = `${role === 'ai' ? 'AI' : 'Kamu'} • <span>${fmt()}</span>`;

      wrap.appendChild(bubble);
      wrap.appendChild(meta);

      group.appendChild(avatar);
      group.appendChild(wrap);

      timeline.appendChild(group);
      scrollToBottom();
    }

    function scrollToBottom(){timeline.scrollTop = timeline.scrollHeight}

    text.addEventListener('keydown', (e)=>{
      if(e.key === 'Enter' && !e.shiftKey){
        e.preventDefault();
        document.getElementById('send').click();
      }
    });

    document.querySelectorAll('[data-time]').forEach(el=>el.textContent = fmt());
