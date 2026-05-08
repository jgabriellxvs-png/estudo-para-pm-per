pdfjsLib.GlobalWorkerOptions.workerSrc =
    'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

let pdfPages = [];
let currentPage = 0;
let liAtivo = null;

fetch('arquivos.json')
    .then(r => r.json())
    .then(data => iniciar(data.materiais))
    .catch(() => {
        document.getElementById('semArquivos').style.display = 'block';
    });

function iniciar(materiais) {
    if (!materiais || materiais.length === 0) {
        document.getElementById('semArquivos').style.display = 'block';
        return;
    }

    document.getElementById('main').style.display = 'flex';

    const grupos = {};
    materiais.forEach((m, i) => {
        const cat = m.categoria || 'Geral';
        if (!grupos[cat]) grupos[cat] = [];
        grupos[cat].push({ ...m, index: i });
    });

    const container = document.getElementById('categorias');
    Object.entries(grupos).forEach(([cat, itens]) => {
        const grupo = document.createElement('div');
        grupo.className = 'grupo';
        grupo.innerHTML = `<div class="cat-label">${cat}</div>`;

        const ul = document.createElement('ul');
        ul.className = 'fileList';
        itens.forEach(m => {
            const li = document.createElement('li');
            const ext = m.arquivo.split('.').pop().toLowerCase();
            const icon = ext === 'pdf' ? '📄' : '🖼️';
            li.innerHTML = `${icon} <span>${m.nome}</span>`;
            li.onclick = () => abrirMaterial(m, li);
            ul.appendChild(li);
        });

        grupo.appendChild(ul);
        container.appendChild(grupo);
    });
}

function abrirMaterial(m, li) {
    if (liAtivo) liAtivo.classList.remove('active');
    li.classList.add('active');
    liAtivo = li;

    document.getElementById('fileName').textContent = m.nome;
    document.getElementById('navControls').style.display = 'none';
    document.getElementById('viewerContent').innerHTML = '<p class="placeholder">Carregando...</p>';

    pdfPages = [];
    currentPage = 0;

    const ext = m.arquivo.split('.').pop().toLowerCase();
    const caminho = 'materiais/' + m.arquivo;

    if (ext === 'pdf') {
        carregarPDF(caminho);
    } else {
        carregarImagem(caminho);
    }
}

function carregarImagem(caminho) {
    const vc = document.getElementById('viewerContent');
    vc.innerHTML = '';
    const img = document.createElement('img');
    img.src = caminho;
    img.onerror = () => vc.innerHTML = '<p class="placeholder erro">❌ Arquivo não encontrado em materiais/</p>';
    vc.appendChild(img);
}

async function carregarPDF(caminho) {
    const vc = document.getElementById('viewerContent');
    try {
        const pdf = await pdfjsLib.getDocument(caminho).promise;
        pdfPages = [];

        for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const viewport = page.getViewport({ scale: 1.5 });
            const canvas = document.createElement('canvas');
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
            pdfPages.push(canvas);
        }

        vc.innerHTML = '';
        mostrarPagina(0);

        if (pdfPages.length > 1) {
            document.getElementById('navControls').style.display = 'flex';
        }
    } catch {
        vc.innerHTML = '<p class="placeholder erro">❌ Arquivo não encontrado em materiais/</p>';
    }
}

function mostrarPagina(index) {
    const vc = document.getElementById('viewerContent');
    vc.innerHTML = '';
    vc.appendChild(pdfPages[index]);
    currentPage = index;
    document.getElementById('slideCounter').textContent = `${currentPage + 1} / ${pdfPages.length}`;
}

function prevSlide() {
    if (currentPage > 0) mostrarPagina(currentPage - 1);
}

function nextSlide() {
    if (currentPage < pdfPages.length - 1) mostrarPagina(currentPage + 1);
}

function closeViewer() {
    document.getElementById('viewerContent').innerHTML = '<p class="placeholder">Selecione um material na lista</p>';
    document.getElementById('navControls').style.display = 'none';
    document.getElementById('fileName').textContent = '—';
    if (liAtivo) { liAtivo.classList.remove('active'); liAtivo = null; }
}

document.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') nextSlide();
    if (e.key === 'ArrowLeft') prevSlide();
});
