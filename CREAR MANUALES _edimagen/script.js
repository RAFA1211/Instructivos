// Estado de la aplicación
const appState = {
    isCapturing: false,
    tutorial: {
        id: generateId(),
        title: "Nuevo tutorial",
        steps: []
    },
    currentStepIndex: -1,
    editingStepIndex: -1
};

// Elementos DOM
const elements = {
    startCaptureBtn: document.getElementById('startCaptureBtn'),
    captureBtn: document.getElementById('captureBtn'),
    newTutorialBtn: document.getElementById('newTutorialBtn'),
    saveBtn: document.getElementById('saveBtn'),
    shareBtn: document.getElementById('shareBtn'),
    captureScreen: document.getElementById('captureScreen'),
    stepsContainer: document.getElementById('stepsContainer'),
    tutorialTitle: document.getElementById('tutorialTitle'),
    shareLink: document.getElementById('shareLink'),
    copyLinkBtn: document.getElementById('copyLinkBtn'),
    editStepModal: document.getElementById('editStepModal'),
    closeModal: document.getElementById('closeModal'),
    stepDescription: document.getElementById('stepDescription'),
    stepImage: document.getElementById('stepImage'),
    cancelEditBtn: document.getElementById('cancelEditBtn'),
    saveEditBtn: document.getElementById('saveEditBtn')
};

// Event Listeners
elements.startCaptureBtn.addEventListener('click', toggleCapture);
elements.captureBtn.addEventListener('click', captureStep);
elements.newTutorialBtn.addEventListener('click', createNewTutorial);
elements.saveBtn.addEventListener('click', saveTutorial);
elements.shareBtn.addEventListener('click', shareTutorial);
elements.copyLinkBtn.addEventListener('click', copyShareLink);
elements.closeModal.addEventListener('click', closeModal);
elements.cancelEditBtn.addEventListener('click', closeModal);
elements.saveEditBtn.addEventListener('click', saveStepEdit);
elements.tutorialTitle.addEventListener('input', updateTutorialTitle);
elements.captureScreen.addEventListener('click', handleCaptureScreenClick);

// Inicializar la aplicación
initApp();

function initApp() {
    elements.tutorialTitle.value = appState.tutorial.title;
    updateShareLink();
    renderSteps();
}

async function toggleCapture() {
    appState.isCapturing = !appState.isCapturing;
    
    if (appState.isCapturing) {
        elements.startCaptureBtn.innerHTML = '<span>⏹️</span> Detener Captura';
        elements.startCaptureBtn.classList.add('btn-danger');
        
        try {
            // Solicitar acceso a la pantalla
            appState.mediaStream = await navigator.mediaDevices.getDisplayMedia({
                video: true
            });
            
            // Mostrar vista previa
            const videoPreview = document.createElement('video');
            videoPreview.srcObject = appState.mediaStream;
            videoPreview.autoplay = true;
            videoPreview.style.width = '100%';
            videoPreview.style.height = '100%';
            elements.captureScreen.innerHTML = '';
            elements.captureScreen.appendChild(videoPreview);
            
        } catch (err) {
            console.error("Error al obtener permisos de captura:", err);
            alert("No se pudo obtener permiso para capturar la pantalla");
            appState.isCapturing = false;
            elements.startCaptureBtn.innerHTML = '<span>📷</span> Iniciar Captura';
            elements.startCaptureBtn.classList.remove('btn-danger');
            return;
        }
    } else {
        // Detener captura
        if (appState.mediaStream) {
            appState.mediaStream.getTracks().forEach(track => track.stop());
        }
        
        elements.startCaptureBtn.innerHTML = '<span>📷</span> Iniciar Captura';
        elements.startCaptureBtn.classList.remove('btn-danger');
        elements.captureScreen.innerHTML = '<div class="placeholder-screen"><div class="placeholder-icon">📸</div><p>Haz clic en "Iniciar Captura" para comenzar a grabar tu tutorial</p></div>';
    }
}

function handleCaptureScreenClick(e) {
    if (appState.isCapturing) {
        captureStep();
    }
}

async function captureStep() {
    if (!appState.isCapturing || !appState.mediaStream) {
        alert('Por favor, inicia la captura primero.');
        return;
    }

    try {
        const videoTrack = appState.mediaStream.getVideoTracks()[0];
        const imageCapture = new ImageCapture(videoTrack);
        const bitmap = await imageCapture.grabFrame();
        
        // Convertir a canvas para obtener URL
        const canvas = document.createElement('canvas');
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        const context = canvas.getContext('2d');
        context.drawImage(bitmap, 0, 0);
        
        const imageUrl = canvas.toDataURL('image/png');
        
        // Crear nuevo paso con la imagen real
        const newStep = {
            id: generateId(),
            imageUrl: imageUrl,
            description: `Paso ${appState.tutorial.steps.length + 1}: Describe lo que debes hacer en este paso.`,
            timestamp: new Date().toISOString()
        };

        appState.tutorial.steps.push(newStep);
        appState.currentStepIndex = appState.tutorial.steps.length - 1;
        
        renderSteps();
    } catch (err) {
        console.error("Error al capturar imagen:", err);
        alert("No se pudo capturar la imagen.");
    }
}

function renderSteps() {
    elements.stepsContainer.innerHTML = '';
    
    if (appState.tutorial.steps.length === 0) {
        elements.stepsContainer.innerHTML = `
            <div style="padding: 20px; text-align: center; color: var(--secondary-color);">
                <p>Aún no hay pasos en este tutorial.</p>
                <p>Haz clic en "Iniciar Captura" para comenzar.</p>
            </div>
        `;
        return;
    }

    appState.tutorial.steps.forEach((step, index) => {
        const stepElement = document.createElement('div');
        stepElement.className = 'step';
        stepElement.dataset.stepId = step.id;
        
        stepElement.innerHTML = `
            <div class="step-number">${index + 1}</div>
            <div class="step-content">
                <img src="${step.imageUrl}" alt="Paso ${index + 1}" class="step-image">
                <div>${step.description}</div>
                <div class="step-controls">
                    <button class="step-btn step-btn-edit" data-index="${index}">Editar</button>
                    <button class="step-btn step-btn-delete" data-index="${index}">Eliminar</button>
                </div>
            </div>
        `;
        
        elements.stepsContainer.appendChild(stepElement);
        
        // Agregar event listeners para los botones de editar y eliminar
        const editBtn = stepElement.querySelector('.step-btn-edit');
        const deleteBtn = stepElement.querySelector('.step-btn-delete');
        
        editBtn.addEventListener('click', () => openEditModal(index));
        deleteBtn.addEventListener('click', () => deleteStep(index));
    });
}

function openEditModal(index) {
    appState.editingStepIndex = index;
    const step = appState.tutorial.steps[index];
    
    elements.stepDescription.value = step.description;
    elements.stepImage.src = step.imageUrl;
    
    elements.editStepModal.style.display = 'flex';
}

function closeModal() {
    elements.editStepModal.style.display = 'none';
    appState.editingStepIndex = -1;
}

function saveStepEdit() {
    if (appState.editingStepIndex === -1) return;
    
    appState.tutorial.steps[appState.editingStepIndex].description = elements.stepDescription.value;
    
    renderSteps();
    closeModal();
}

function deleteStep(index) {
    if (confirm('¿Estás seguro de que deseas eliminar este paso?')) {
        appState.tutorial.steps.splice(index, 1);
        renderSteps();
    }
}

function createNewTutorial() {
    if (appState.tutorial.steps.length > 0) {
        if (!confirm('¿Estás seguro de que deseas crear un nuevo tutorial? Se perderán los cambios no guardados.')) {
            return;
        }
    }
    
    appState.tutorial = {
        id: generateId(),
        title: "Nuevo tutorial",
        steps: []
    };
    
    elements.tutorialTitle.value = appState.tutorial.title;
    updateShareLink();
    renderSteps();
}

function updateTutorialTitle(e) {
    appState.tutorial.title = e.target.value;
    updateShareLink();
}

function updateShareLink() {
    elements.shareLink.value = `https://creatutorial.app/t/${appState.tutorial.id}`;
}

function saveTutorial() {
    // Mostrar un indicador de carga
    const originalBtnText = elements.saveBtn.innerHTML;
    elements.saveBtn.innerHTML = '<span>⏳</span> Guardando...';
    elements.saveBtn.disabled = true;

    // Preparar los datos para enviar
    const tutorialData = JSON.stringify(appState.tutorial);
    
    // En una aplicación real, esto enviaría los datos a un servidor
    // Simulamos una conexión al servidor con setTimeout
    setTimeout(() => {
        // Guardar localmente como respaldo
        localStorage.setItem(`tutorial_${appState.tutorial.id}`, tutorialData);
        
        // Simulamos una respuesta exitosa del servidor
        const serverResponse = {
            success: true,
            message: 'Tutorial guardado correctamente en el servidor',
            tutorialId: appState.tutorial.id
        };
        
        // Restablecer el botón
        elements.saveBtn.innerHTML = originalBtnText;
        elements.saveBtn.disabled = false;
        
        // Mostrar mensaje de éxito
        alert(serverResponse.message);
        
        // Actualizar el enlace de compartir con el ID confirmado
        updateShareLink();
    }, 1500); // Simulamos una demora de 1.5 segundos
}

function loadTutorial(id) {
    // Si se proporciona un ID, carga ese tutorial específico
    if (id) {
        const tutorialData = localStorage.getItem(`tutorial_${id}`);
        if (tutorialData) {
            appState.tutorial = JSON.parse(tutorialData);
            elements.tutorialTitle.value = appState.tutorial.title;
            updateShareLink();
            renderSteps();
            return true;
        }
        return false;
    }
    
    // Si no se proporciona ID, muestra el selector de tutoriales
    // Obtener una lista de todos los tutoriales guardados en localStorage
    const tutorialKeys = Object.keys(localStorage).filter(key => key.startsWith('tutorial_'));
    
    if (tutorialKeys.length === 0) {
        alert('No hay tutoriales guardados para cargar.');
        return false;
    }
    
    // Crear un modal simple para seleccionar un tutorial
    const selectModal = document.createElement('div');
    selectModal.className = 'modal';
    selectModal.style.display = 'flex';
    
    selectModal.innerHTML = `
        <div class="modal-content">
            <div class="modal-header">
                <div class="modal-title">Cargar tutorial</div>
                <button class="modal-close" id="closeSelectModal">&times;</button>
            </div>
            <div class="modal-body">
                <p>Selecciona un tutorial para cargar:</p>
                <select id="tutorialSelect" style="width: 100%; padding: 8px; margin-top: 10px;">
                    ${tutorialKeys.map(key => {
                        const tutorial = JSON.parse(localStorage.getItem(key));
                        return `<option value="${key.replace('tutorial_', '')}">${tutorial.title} (${new Date(tutorial.steps[0]?.timestamp || Date.now()).toLocaleDateString()})</option>`;
                    }).join('')}
                </select>
            </div>
            <div class="modal-footer">
                <button class="btn btn-secondary" id="cancelLoadBtn">Cancelar</button>
                <button class="btn btn-primary" id="confirmLoadBtn">Cargar</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(selectModal);
    
    // Event listeners para el modal
    document.getElementById('closeSelectModal').addEventListener('click', () => {
        document.body.removeChild(selectModal);
    });
    
    document.getElementById('cancelLoadBtn').addEventListener('click', () => {
        document.body.removeChild(selectModal);
    });
    
    document.getElementById('confirmLoadBtn').addEventListener('click', () => {
        const select = document.getElementById('tutorialSelect');
        const selectedId = select.value;
        
        if (selectedId) {
            document.body.removeChild(selectModal);
            // Usa la misma función para cargar el tutorial seleccionado
            if (loadTutorial(selectedId)) {
                alert('Tutorial cargado correctamente.');
            }
        }
    });
    
    return true;
}

function updateShareLink() {
    const baseUrl = window.location.origin + window.location.pathname;
    const viewPath = baseUrl.substring(0, baseUrl.lastIndexOf('/') + 1) + 'view.html';
    elements.shareLink.value = `${viewPath}?id=${appState.tutorial.id}`;
}

function shareTutorial() {
    // En una aplicación real, aquí se generaría un enlace compartible
    alert('Enlace generado! Puedes copiarlo desde el campo de texto.');
}

function copyShareLink() {
    elements.shareLink.select();
    document.execCommand('copy');
    alert('Enlace copiado al portapapeles!');
}

function generateId() {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}
// Añadir a los elementos DOM
elements.exportPdfBtn = document.getElementById('exportPdfBtn');

// Añadir Event Listener
elements.exportPdfBtn.addEventListener('click', exportToPdf);

function exportToPdf() {
    // Verificar si hay pasos para exportar
    if (appState.tutorial.steps.length === 0) {
        alert('No hay contenido para exportar. Añade pasos a tu tutorial primero.');
        return;
    }
    
    // Crear un elemento temporal para renderizar el PDF
    const pdfContent = document.createElement('div');
    pdfContent.className = 'pdf-export';
    pdfContent.style.padding = '20px';
    pdfContent.style.backgroundColor = 'white';
    pdfContent.style.width = '210mm'; // Tamaño A4
    pdfContent.style.position = 'absolute';
    pdfContent.style.left = '-9999px';
    
    // Añadir título
    const titleEl = document.createElement('h1');
    titleEl.textContent = appState.tutorial.title;
    titleEl.style.textAlign = 'center';
    titleEl.style.marginBottom = '20px';
    pdfContent.appendChild(titleEl);
    
    // Añadir pasos
    appState.tutorial.steps.forEach((step, index) => {
        const stepEl = document.createElement('div');
        stepEl.style.marginBottom = '30px';
        stepEl.style.borderBottom = '1px solid #eee';
        stepEl.style.paddingBottom = '20px';
        
        const stepTitle = document.createElement('h3');
        stepTitle.textContent = `Paso ${index + 1}`;
        stepEl.appendChild(stepTitle);
        
        const stepImg = document.createElement('img');
        stepImg.src = step.imageUrl;
        stepImg.style.maxWidth = '100%';
        stepImg.style.marginBottom = '10px';
        stepImg.style.border = '1px solid #ddd';
        stepEl.appendChild(stepImg);
        
        const stepDesc = document.createElement('p');
        stepDesc.textContent = step.description;
        stepEl.appendChild(stepDesc);
        
        pdfContent.appendChild(stepEl);
    });
    
    // Añadir al body para renderizar
    document.body.appendChild(pdfContent);
    
    // Usar html2canvas para convertir el contenido a imagen
    html2canvas(pdfContent).then(canvas => {
        // Eliminar el elemento temporal
        document.body.removeChild(pdfContent);
        
        // Crear PDF con jsPDF
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF('p', 'mm', 'a4');
        
        // Convertir canvas a imagen y añadir al PDF
        const imgData = canvas.toDataURL('image/png');
        const imgWidth = 210; // A4 width in mm
        const pageHeight = 297; // A4 height in mm
        const imgHeight = canvas.height * imgWidth / canvas.width;
        let heightLeft = imgHeight;
        let position = 0;
        
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
        
        // Si el contenido ocupa más de una página, añadir páginas adicionales
        while (heightLeft >= 0) {
            position = heightLeft - imgHeight;
            pdf.addPage();
            pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
            heightLeft -= pageHeight;
        }
        
        // Guardar PDF
        pdf.save(`${appState.tutorial.title.replace(/\s+/g, '_')}.pdf`);
    });
}
// Añadir un nuevo botón para cargar tutoriales
elements.loadBtn = document.createElement('button');
elements.loadBtn.className = 'btn btn-secondary';
elements.loadBtn.innerHTML = '<span>📂</span> Cargar Tutorial';
elements.loadBtn.addEventListener('click', () => loadTutorial()); // Sin parámetro

// Insertar el botón en la barra de herramientas
const toolbarFirstDiv = document.querySelector('.toolbar > div:first-child');
toolbarFirstDiv.appendChild(elements.loadBtn);

// Agregar elementos DOM para la edición de imágenes
elements.editImageModal = document.getElementById('editImageModal');
elements.closeImageModal = document.getElementById('closeImageModal');
elements.addTextBtn = document.getElementById('addTextBtn');
elements.addArrowBtn = document.getElementById('addArrowBtn');
elements.addRectBtn = document.getElementById('addRectBtn');
elements.addCircleBtn = document.getElementById('addCircleBtn');
elements.deleteObjectBtn = document.getElementById('deleteObjectBtn');
elements.cancelImageEditBtn = document.getElementById('cancelImageEditBtn');
elements.saveImageEditBtn = document.getElementById('saveImageEditBtn');
elements.imageCanvas = document.getElementById('imageCanvas');

// Variables para el editor de imágenes
let canvas;
let fabricCanvas;
let currentImageUrl;

// Event listeners para la edición de imágenes
elements.closeImageModal.addEventListener('click', closeImageEditor);
elements.cancelImageEditBtn.addEventListener('click', closeImageEditor);
elements.saveImageEditBtn.addEventListener('click', saveImageEdit);
elements.addTextBtn.addEventListener('click', addTextToImage);
elements.addArrowBtn.addEventListener('click', addArrowToImage);
elements.addRectBtn.addEventListener('click', addRectangleToImage);
elements.addCircleBtn.addEventListener('click', addCircleToImage);
elements.deleteObjectBtn.addEventListener('click', deleteSelectedObject);

// Modificar la función openEditModal para añadir un botón de edición de imagen
function openEditModal(index) {
    appState.editingStepIndex = index;
    const step = appState.tutorial.steps[index];
    
    elements.stepDescription.value = step.description;
    elements.stepImage.src = step.imageUrl;
    
// Añadir botón para editar imagen
const editImageBtn = document.createElement('button');
editImageBtn.id = 'editImageBtn'; // <-- ✅ ESTA LÍNEA ES LA CLAVE
editImageBtn.className = 'btn btn-secondary';
editImageBtn.textContent = 'Editar imagen';
editImageBtn.style.marginRight = '10px';
editImageBtn.addEventListener('click', () => {
    // Cerrar modal actual
    elements.editStepModal.style.display = 'none';
    // Abrir editor de imágenes
    openImageEditor(step.imageUrl);
});

// Insertar botón en el footer del modal
const modalFooter = elements.editStepModal.querySelector('.modal-footer');
if (!modalFooter.querySelector('#editImageBtn')) {
    modalFooter.insertBefore(editImageBtn, elements.cancelEditBtn);
}
    
    elements.editStepModal.style.display = 'flex';
}

// Función para abrir el editor de imágenes
function openImageEditor(imageUrl) {
    currentImageUrl = imageUrl;
    
    // Inicializar el canvas de Fabric.js
    if (!fabricCanvas) {
        fabricCanvas = new fabric.Canvas('imageCanvas');
    } else {
        fabricCanvas.clear();
    }
    
    // Cargar la imagen en el canvas
    fabric.Image.fromURL(imageUrl, function(img) {
        // Escalar la imagen para que se ajuste al canvas
        const scale = Math.min(
            fabricCanvas.width / img.width, 
            fabricCanvas.height / img.height
        );
        
        img.scale(scale);
        
        // Centrar la imagen en el canvas
        fabricCanvas.centerObject(img);
        img.setCoords();
        
        // Añadir la imagen al canvas
        fabricCanvas.add(img);
        fabricCanvas.setBackgroundImage(img, fabricCanvas.renderAll.bind(fabricCanvas));
        
        // Mostrar el modal
        elements.editImageModal.style.display = 'flex';
    });
}

// Función para cerrar el editor de imágenes
function closeImageEditor() {
    elements.editImageModal.style.display = 'none';
}

// Función para guardar la imagen editada
function saveImageEdit() {
    if (!fabricCanvas) return;
    
    // Convertir el canvas a imagen
    const editedImageUrl = fabricCanvas.toDataURL('image/png');
    
    // Actualizar la imagen en el paso actual
    appState.tutorial.steps[appState.editingStepIndex].imageUrl = editedImageUrl;
    
    // Actualizar la vista previa en el modal de edición del paso
    elements.stepImage.src = editedImageUrl;
    
    // Cerrar el editor de imágenes
    closeImageEditor();
    
    // Volver a abrir el modal de edición del paso
    elements.editStepModal.style.display = 'flex';
}

// Funciones para añadir elementos a la imagen
function addTextToImage() {
    const text = new fabric.IText('Texto', {
        left: 100,
        top: 100,
        fill: 'red',
        fontSize: 20
    });
    
    fabricCanvas.add(text);
    fabricCanvas.setActiveObject(text);
}

function addArrowToImage() {
    // Crear una flecha usando línea y triángulo
    const line = new fabric.Line([50, 100, 200, 100], {
        stroke: 'red',
        strokeWidth: 2
    });
    
    const triangle = new fabric.Triangle({
        width: 15,
        height: 15,
        fill: 'red',
        left: 200,
        top: 100,
        angle: 90
    });
    
    // Agrupar los elementos para formar una flecha
    const arrow = new fabric.Group([line, triangle], {
        left: 100,
        top: 100
    });
    
    fabricCanvas.add(arrow);
    fabricCanvas.setActiveObject(arrow);
}

function addRectangleToImage() {
    const rect = new fabric.Rect({
        left: 100,
        top: 100,
        width: 100,
        height: 50,
        fill: 'transparent',
        stroke: 'red',
        strokeWidth: 2
    });
    
    fabricCanvas.add(rect);
    fabricCanvas.setActiveObject(rect);
}

function addCircleToImage() {
    const circle = new fabric.Circle({
        left: 100,
        top: 100,
        radius: 30,
        fill: 'transparent',
        stroke: 'red',
        strokeWidth: 2
    });
    
    fabricCanvas.add(circle);
    fabricCanvas.setActiveObject(circle);
}

function deleteSelectedObject() {
    const activeObject = fabricCanvas.getActiveObject();
    if (activeObject) {
        fabricCanvas.remove(activeObject);
    }
}

// Variables para controles de formato
let textControls;

// Función para mostrar controles de formato cuando se selecciona texto
function updateTextControls() {
    const activeObject = fabricCanvas.getActiveObject();
    
    // Eliminar controles anteriores si existen
    if (textControls) {
        textControls.remove();
    }
    
    // Solo crear controles si el objeto seleccionado es texto
    if (activeObject && activeObject.type === 'i-text') {
        // Crear contenedor para controles
        textControls = document.createElement('div');
        textControls.className = 'text-controls';
        textControls.style.marginBottom = '15px';
        textControls.style.padding = '10px';
        textControls.style.border = '1px solid #ddd';
        textControls.style.borderRadius = '4px';
        
        // Controles para tipo de fuente
        const fontFamily = document.createElement('select');
        fontFamily.innerHTML = `
            <option value="Arial">Arial</option>
            <option value="Verdana">Verdana</option>
            <option value="Times New Roman">Times New Roman</option>
            <option value="Courier New">Courier New</option>
            <option value="Georgia">Georgia</option>
            <option value="Trebuchet MS">Trebuchet MS</option>
            <option value="Impact">Impact</option>
        `;
        fontFamily.value = activeObject.fontFamily || 'Arial';
        fontFamily.style.marginRight = '10px';
        fontFamily.style.padding = '5px';
        fontFamily.addEventListener('change', (e) => {
            activeObject.set('fontFamily', e.target.value);
            fabricCanvas.renderAll();
        });
        
        // Control para tamaño de fuente
        const fontSize = document.createElement('input');
        fontSize.type = 'number';
        fontSize.min = '8';
        fontSize.max = '72';
        fontSize.value = activeObject.fontSize || 20;
        fontSize.style.width = '60px';
        fontSize.style.marginRight = '10px';
        fontSize.style.padding = '5px';
        fontSize.addEventListener('change', (e) => {
            activeObject.set('fontSize', parseInt(e.target.value, 10));
            fabricCanvas.renderAll();
        });
        
        // Control para color de texto
        const textColor = document.createElement('input');
        textColor.type = 'color';
        textColor.value = activeObject.fill || '#ff0000';
        textColor.style.marginRight = '10px';
        textColor.addEventListener('change', (e) => {
            activeObject.set('fill', e.target.value);
            fabricCanvas.renderAll();
        });
        
        // Botones para estilos de texto
        const boldBtn = document.createElement('button');
        boldBtn.innerHTML = 'B';
        boldBtn.style.fontWeight = 'bold';
        boldBtn.style.marginRight = '5px';
        boldBtn.style.padding = '5px 10px';
        boldBtn.addEventListener('click', () => {
            activeObject.set('fontWeight', activeObject.fontWeight === 'bold' ? 'normal' : 'bold');
            fabricCanvas.renderAll();
        });
        
        const italicBtn = document.createElement('button');
        italicBtn.innerHTML = 'I';
        italicBtn.style.fontStyle = 'italic';
        italicBtn.style.marginRight = '5px';
        italicBtn.style.padding = '5px 10px';
        italicBtn.addEventListener('click', () => {
            activeObject.set('fontStyle', activeObject.fontStyle === 'italic' ? 'normal' : 'italic');
            fabricCanvas.renderAll();
        });
        
        const underlineBtn = document.createElement('button');
        underlineBtn.innerHTML = 'U';
        underlineBtn.style.textDecoration = 'underline';
        underlineBtn.style.padding = '5px 10px';
        underlineBtn.addEventListener('click', () => {
            activeObject.set('underline', !activeObject.underline);
            fabricCanvas.renderAll();
        });
        
        // Añadir etiquetas
        const fontLabel = document.createElement('span');
        fontLabel.textContent = 'Fuente: ';
        fontLabel.style.marginRight = '5px';
        
        const sizeLabel = document.createElement('span');
        sizeLabel.textContent = 'Tamaño: ';
        sizeLabel.style.marginRight = '5px';
        sizeLabel.style.marginLeft = '10px';
        
        const colorLabel = document.createElement('span');
        colorLabel.textContent = 'Color: ';
        colorLabel.style.marginRight = '5px';
        colorLabel.style.marginLeft = '10px';
        
        // Añadir controles al contenedor
        textControls.appendChild(fontLabel);
        textControls.appendChild(fontFamily);
        
        textControls.appendChild(sizeLabel);
        textControls.appendChild(fontSize);
        
        textControls.appendChild(colorLabel);
        textControls.appendChild(textColor);
        
        textControls.appendChild(document.createElement('br'));
        textControls.appendChild(document.createElement('br'));
        
        textControls.appendChild(boldBtn);
        textControls.appendChild(italicBtn);
        textControls.appendChild(underlineBtn);
        
        // Añadir al DOM, justo antes del canvas
        const canvasContainer = elements.imageCanvas.parentElement;
        canvasContainer.parentElement.insertBefore(textControls, canvasContainer);
    }
}
// Variables para controles de formato de formas
let shapeControls;

// Función para mostrar controles cuando se selecciona una forma
function updateShapeControls() {
    const activeObject = fabricCanvas.getActiveObject();
    
    // Eliminar controles anteriores si existen
    if (shapeControls) {
        shapeControls.remove();
    }
    
    // Solo crear controles si el objeto seleccionado es una forma
    if (activeObject && (activeObject.type === 'rect' || activeObject.type === 'circle' || 
        activeObject.type === 'line' || activeObject.type === 'group')) {
        
        // Crear contenedor para controles
        shapeControls = document.createElement('div');
        shapeControls.className = 'shape-controls';
        shapeControls.style.marginBottom = '15px';
        shapeControls.style.padding = '10px';
        shapeControls.style.border = '1px solid #ddd';
        shapeControls.style.borderRadius = '4px';
        
        // Control para color de borde
        const strokeColor = document.createElement('input');
        strokeColor.type = 'color';
        strokeColor.value = activeObject.stroke || '#ff0000';
        strokeColor.style.marginRight = '10px';
        strokeColor.addEventListener('change', (e) => {
            if (activeObject.type === 'group') {
                // Para grupos (como flechas), aplicar a todos los objetos del grupo
                activeObject._objects.forEach(obj => {
                    obj.set('stroke', e.target.value);
                    if (obj.type === 'triangle') {
                        obj.set('fill', e.target.value);
                    }
                });
            } else {
                activeObject.set('stroke', e.target.value);
            }
            fabricCanvas.renderAll();
        });
        
        // Control para grosor de línea
        const strokeWidth = document.createElement('input');
        strokeWidth.type = 'number';
        strokeWidth.min = '1';
        strokeWidth.max = '20';
        strokeWidth.value = activeObject.strokeWidth || 2;
        strokeWidth.style.width = '60px';
        strokeWidth.style.marginRight = '10px';
        strokeWidth.style.padding = '5px';
        strokeWidth.addEventListener('change', (e) => {
            if (activeObject.type === 'group') {
                // Para grupos (como flechas), aplicar a todos los objetos del grupo
                activeObject._objects.forEach(obj => {
                    if (obj.type !== 'triangle') {
                        obj.set('strokeWidth', parseInt(e.target.value, 10));
                    }
                });
            } else {
                activeObject.set('strokeWidth', parseInt(e.target.value, 10));
            }
            fabricCanvas.renderAll();
        });
        
        // Control para relleno (solo para rectángulos y círculos)
        if (activeObject.type === 'rect' || activeObject.type === 'circle') {
            const fillColor = document.createElement('input');
            fillColor.type = 'color';
            fillColor.value = activeObject.fill || 'transparent';
            fillColor.style.marginRight = '10px';
            fillColor.addEventListener('change', (e) => {
                activeObject.set('fill', e.target.value);
                fabricCanvas.renderAll();
            });
            
            const fillLabel = document.createElement('span');
            fillLabel.textContent = 'Relleno: ';
            fillLabel.style.marginRight = '5px';
            fillLabel.style.marginLeft = '10px';
            
            shapeControls.appendChild(fillLabel);
            shapeControls.appendChild(fillColor);
        }
        
        // Añadir etiquetas
        const strokeColorLabel = document.createElement('span');
        strokeColorLabel.textContent = 'Color: ';
        strokeColorLabel.style.marginRight = '5px';
        
        const strokeWidthLabel = document.createElement('span');
        strokeWidthLabel.textContent = 'Grosor: ';
        strokeWidthLabel.style.marginRight = '5px';
        strokeWidthLabel.style.marginLeft = '10px';
        
        // Añadir controles al contenedor
        shapeControls.appendChild(strokeColorLabel);
        shapeControls.appendChild(strokeColor);
        
        shapeControls.appendChild(strokeWidthLabel);
        shapeControls.appendChild(strokeWidth);
        
        // Añadir al DOM, justo antes del canvas
        const canvasContainer = elements.imageCanvas.parentElement;
        canvasContainer.parentElement.insertBefore(shapeControls, canvasContainer);
    }
}

function addArrowToImage() {
    // Posición donde colocar la flecha
    const startX = 100;
    const startY = 100;
    const endX = 200;
    const endY = 100;
    
    // Crear la línea principal
    const line = new fabric.Line([0, 0, endX - startX, 0], {
        stroke: 'red',
        strokeWidth: 2,
        left: startX,
        top: startY
    });
    
    // Calcular la rotación para el triángulo (punta de la flecha)
    const angle = 0; // Para una flecha horizontal
    
    // Crear el triángulo (punta de la flecha)
    const triangle = new fabric.Triangle({
        width: 15,
        height: 15,
        fill: 'red',
        left: endX - 15, // Ajuste para que quede al final de la línea
        top: startY - 7.5, // Centrar verticalmente
        angle: angle + 90 // Rotar para que apunte en la dirección correcta
    });
    
    // Agrupar para crear la flecha completa
    const arrow = new fabric.Group([line, triangle], {
        left: startX,
        top: startY,
        hasControls: true,
        hasBorders: true
    });
    
    fabricCanvas.add(arrow);
    fabricCanvas.setActiveObject(arrow);
}
// Función para abrir el editor de imágenes
function openImageEditor(imageUrl) {
    currentImageUrl = imageUrl;
    
    // Inicializar el canvas de Fabric.js
    if (!fabricCanvas) {
        fabricCanvas = new fabric.Canvas('imageCanvas');
        
        // Añadir event listener para actualizar controles cuando se selecciona un objeto
        fabricCanvas.on('selection:created', function(options) {
            updateTextControls();
            updateShapeControls();
        });
        
        fabricCanvas.on('selection:updated', function(options) {
            updateTextControls();
            updateShapeControls();
        });
        
        fabricCanvas.on('selection:cleared', function() {
            if (textControls) textControls.remove();
            if (shapeControls) shapeControls.remove();
        });
    } else {
        fabricCanvas.clear();
        
        // Eliminar controles si existen
        if (textControls) textControls.remove();
        if (shapeControls) shapeControls.remove();
    }
    
    // Cargar la imagen en el canvas
    fabric.Image.fromURL(imageUrl, function(img) {
        // Escalar la imagen para que se ajuste al canvas
        const scale = Math.min(
            fabricCanvas.width / img.width, 
            fabricCanvas.height / img.height
        );
        
        img.scale(scale);
        
        // Centrar la imagen en el canvas
        fabricCanvas.centerObject(img);
        img.setCoords();
        
        // Añadir la imagen al canvas como fondo
        fabricCanvas.setBackgroundImage(img, fabricCanvas.renderAll.bind(fabricCanvas));
        
        // Mostrar el modal
        elements.editImageModal.style.display = 'flex';
    });
}
// Añadir controles de dibujo al DOM
function addDrawingControls() {
    const drawingToolbar = document.querySelector('.image-editor-toolbar');
    
    // Añadir selector de color
    const colorPicker = document.createElement('input');
    colorPicker.type = 'color';
    colorPicker.id = 'drawingColor';
    colorPicker.value = '#ff0000'; // Rojo por defecto
    colorPicker.style.marginLeft = '10px';
    
    const colorLabel = document.createElement('span');
    colorLabel.textContent = 'Color: ';
    colorLabel.style.marginLeft = '15px';
    
    drawingToolbar.appendChild(colorLabel);
    drawingToolbar.appendChild(colorPicker);
}

// Llamar a esta función después de crear el modal
addDrawingControls();

// Modificar las funciones para usar el color seleccionado
function addTextToImage() {
    const color = document.getElementById('drawingColor').value;
    const text = new fabric.IText('Texto', {
        left: 100,
        top: 100,
        fill: color,
        fontSize: 20,
        fontFamily: 'Arial'
    });
    
    fabricCanvas.add(text);
    fabricCanvas.setActiveObject(text);
}

function addArrowToImage() {
    const color = document.getElementById('drawingColor').value;
    const startX = 100;
    const startY = 100;
    const endX = 200;
    const endY = 100;
    
    const line = new fabric.Line([0, 0, endX - startX, 0], {
        stroke: color,
        strokeWidth: 2,
        left: startX,
        top: startY
    });
    
    const angle = 0;
    
    const triangle = new fabric.Triangle({
        width: 15,
        height: 15,
        fill: color,
        left: endX - 15,
        top: startY - 7.5,
        angle: angle + 90
    });
    
    const arrow = new fabric.Group([line, triangle], {
        left: startX,
        top: startY
    });
    
    fabricCanvas.add(arrow);
    fabricCanvas.setActiveObject(arrow);
}

function addRectangleToImage() {
    const color = document.getElementById('drawingColor').value;
    const rect = new fabric.Rect({
        left: 100,
        top: 100,
        width: 100,
        height: 50,
        fill: 'transparent',
        stroke: color,
        strokeWidth: 2
    });
    
    fabricCanvas.add(rect);
    fabricCanvas.setActiveObject(rect);
}

function addCircleToImage() {
    const color = document.getElementById('drawingColor').value;
    const circle = new fabric.Circle({
        left: 100,
        top: 100,
        radius: 30,
        fill: 'transparent',
        stroke: color,
        strokeWidth: 2
    });
    
    fabricCanvas.add(circle);
    fabricCanvas.setActiveObject(circle);
}

// En JavaScript Icono Editar Imagen
editImageBtn.innerHTML = '<i class="fas fa-edit"></i> Editar imagen';
