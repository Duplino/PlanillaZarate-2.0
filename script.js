// Sistema de Vuelos - Club de Planeadores
class SistemaVuelos {
    constructor() {
        this.vuelos = [];
        this.vueloIdCounter = 1;
        this.pilotos = [];
        this.pilotosRemolcadores = [];
        this.instructores = [];
        this.planeadores = []; // Datos de planeadores desde JSON
        this.estadosVuelo = {
            CREADO: 'creado',
            DESPEGADO: 'despegado',
            CORTADO: 'cortado',
            ATERRIZAJE_REMOLCADOR: 'aterrizaje-remolcador',
            ATERRIZAJE_PLANEADOR: 'aterrizaje-planeador',
            COMPLETADO: 'completado'
        };
        
        // Configuración de display
        this.config = {
            ordenamiento: 'hora',
            direccionOrden: 'desc',
            modoVista: 'compacta',
            filtrosEstado: new Set(['creado', 'despegado', 'cortado', 'aterrizaje-remolcador', 'aterrizaje-planeador']) // Por defecto ocultar completados
        };
        
        this.init();
    }

    async init() {
        this.updateClock();
        setInterval(() => this.updateClock(), 1000);
        await this.loadPilotos();
        this.bindEvents();
    }

    updateClock() {
        const now = new Date();
        const timeString = now.toLocaleTimeString('es-AR', { 
            hour: '2-digit', 
            minute: '2-digit',
            second: '2-digit',
            hour12: false
        });
        document.getElementById('currentTime').textContent = timeString;
    }

    async loadPilotos() {
        try {
            // Cargar pilotos
            const responsePilotos = await fetch('data/pilotos.json');
            const dataPilotos = await responsePilotos.json();
            this.pilotos = dataPilotos.pilotos;
            this.pilotosRemolcadores = dataPilotos.pilotosRemolcadores;
            this.instructores = dataPilotos.instructores;

            // Cargar planeadores
            const responsePlaneadores = await fetch('data/planeadores.json');
            const dataPlaneadores = await responsePlaneadores.json();
            this.planeadores = dataPlaneadores.planeadores;
            
            // Poblar select de planeadores con todos los activos inicialmente
            this.poblarSelectPlaneadores();
            
        } catch (error) {
            console.error('Error cargando datos:', error);
            // Fallback data
            this.pilotos = ["Juan Pérez", "María García", "Carlos López", "Ana Martín", "Luis Rodríguez"];
            this.pilotosRemolcadores = ["Roberto Silva", "Daniel Torres", "Miguel Fernández", "Jorge Castro"];
            this.instructores = ["Roberto Silva", "Daniel Torres", "Miguel Fernández"];
            this.planeadores = [
                {matricula: "LV-ABC", modelo: "ASK 21", dobleComando: true, activo: true},
                {matricula: "LV-DEF", modelo: "DG 1000", dobleComando: true, activo: true},
                {matricula: "LV-GHI", modelo: "Blanik L-13", dobleComando: true, activo: true},
                {matricula: "LV-JKL", modelo: "Ka 8", dobleComando: false, activo: true},
                {matricula: "LV-MNO", modelo: "Discus 2c", dobleComando: false, activo: true}
            ];
            this.poblarSelectPlaneadores();
        }
    }

    bindEvents() {
        // Botón crear vuelo
        document.getElementById('btnCrearVuelo').addEventListener('click', () => {
            this.crearVuelo(false);
        });

        // Botón crear y despegar
        document.getElementById('btnCrearYDespegar').addEventListener('click', () => {
            this.crearVuelo(true);
        });

        // Botón crear vuelo completo
        document.getElementById('btnCrearCompleto').addEventListener('click', () => {
            this.prepararModalVueloCompleto();
        });

        // Botón confirmar vuelo completo
        document.getElementById('btnConfirmarVueloCompleto').addEventListener('click', () => {
            this.crearVueloCompleto();
        });

        // Modal horario
        document.getElementById('btnConfirmarHorario').addEventListener('click', () => {
            this.confirmarHorarioManual();
        });

        // Combobox pilotos
        this.setupCombobox('inputPiloto', 'pilotoSuggestions', this.pilotos);
        this.setupCombobox('inputPilotoRemolcador', 'pilotoRemolcadorSuggestions', this.pilotosRemolcadores);
        this.setupCombobox('inputInstructor', 'instructorSuggestions', this.instructores);

        // Event listener para cambio de tema
        document.getElementById('selectTema').addEventListener('change', (e) => {
            this.manejarCambioTema(e.target.value);
        });

        // Event listeners para configuración de display
        this.bindConfigEvents();

        // Event listeners para búsqueda
        this.bindSearchEvents();
    }

    manejarCambioTema(tema) {
        const divInstructor = document.getElementById('divInstructor');
        const inputInstructor = document.getElementById('inputInstructor');

        // Temas que requieren instructor
        const temasConInstructor = ['IADC', 'IAVS', 'ADAP', 'READ'];

        if (temasConInstructor.includes(tema)) {
            divInstructor.classList.remove('d-none');
            inputInstructor.required = true;
        } else {
            divInstructor.classList.add('d-none');
            inputInstructor.required = false;
            inputInstructor.value = '';
        }

        // Poblar planeadores según el tema seleccionado
        this.poblarSelectPlaneadores(tema);
    }

    poblarSelectPlaneadores(tema = null) {
        const selectPlaneadores = document.getElementById('selectPlaneador');
        const valorActual = selectPlaneadores.value; // Guardar selección actual
        
        // Limpiar opciones actuales excepto la primera
        selectPlaneadores.innerHTML = '<option value="">Seleccionar planeador...</option>';
        
        // Filtrar planeadores según el tema
        let planeadoresDisponibles = this.planeadores.filter(p => p.activo);
        
        // Si es IADC o BAU, solo mostrar doble comando
        if (tema === 'IADC' || tema === 'BAU') {
            planeadoresDisponibles = planeadoresDisponibles.filter(p => p.dobleComando);
        }
        
        // Poblar el select
        planeadoresDisponibles.forEach(planeador => {
            const option = document.createElement('option');
            option.value = planeador.matricula;
            option.textContent = `${planeador.matricula} - ${planeador.modelo}`;
            selectPlaneadores.appendChild(option);
        });
        
        // Restaurar selección si sigue siendo válida
        if (valorActual && Array.from(selectPlaneadores.options).some(opt => opt.value === valorActual)) {
            selectPlaneadores.value = valorActual;
        }
    }

    bindConfigEvents() {
        // Ordenamiento
        document.getElementById('selectOrdenamiento').addEventListener('change', (e) => {
            this.config.ordenamiento = e.target.value;
            this.renderizarVuelos();
        });

        // Dirección del ordenamiento
        document.querySelectorAll('input[name="ordenDireccion"]').forEach(radio => {
            radio.addEventListener('change', (e) => {
                if (e.target.checked) {
                    this.config.direccionOrden = e.target.value;
                    this.renderizarVuelos();
                }
            });
        });

        // Modo de vista
        document.querySelectorAll('input[name="modoVista"]').forEach(radio => {
            radio.addEventListener('change', (e) => {
                if (e.target.checked) {
                    this.config.modoVista = e.target.value;
                    this.renderizarVuelos();
                }
            });
        });

        // Filtros por estado
        document.querySelectorAll('input[type="checkbox"][id^="filter"]').forEach(checkbox => {
            checkbox.addEventListener('change', (e) => {
                const estadoHTML = e.target.value; // Valor en mayúsculas desde HTML
                // Mapear a los estados reales (en minúsculas)
                const mapeoEstados = {
                    'CREADO': 'creado',
                    'DESPEGADO': 'despegado',
                    'CORTADO': 'cortado',
                    'ATERRIZAJE_REMOLCADOR': 'aterrizaje-remolcador',
                    'ATERRIZAJE_PLANEADOR': 'aterrizaje-planeador',
                    'COMPLETADO': 'completado'
                };
                const estadoReal = mapeoEstados[estadoHTML];
                
                if (e.target.checked) {
                    this.config.filtrosEstado.add(estadoReal);
                } else {
                    this.config.filtrosEstado.delete(estadoReal);
                }
                this.renderizarVuelos();
            });
        });
    }

    setupCombobox(inputId, suggestionsId, dataArray) {
        const input = document.getElementById(inputId);
        const suggestions = document.getElementById(suggestionsId);
        let activeIndex = -1;

        input.addEventListener('input', (e) => {
            const query = e.target.value.toLowerCase().trim();
            activeIndex = -1;
            
            if (query.length === 0) {
                suggestions.classList.remove('show');
                suggestions.innerHTML = '';
                return;
            }

            const matches = this.searchPilotos(query, dataArray);
            this.showSuggestions(suggestions, matches, input);
        });

        input.addEventListener('keydown', (e) => {
            const items = suggestions.querySelectorAll('.suggestion-item');
            
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                activeIndex = Math.min(activeIndex + 1, items.length - 1);
                this.updateActiveSuggestion(items, activeIndex);
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                activeIndex = Math.max(activeIndex - 1, -1);
                this.updateActiveSuggestion(items, activeIndex);
            } else if (e.key === 'Enter') {
                e.preventDefault();
                if (activeIndex >= 0 && items[activeIndex]) {
                    input.value = items[activeIndex].textContent;
                    suggestions.classList.remove('show');
                    suggestions.innerHTML = '';
                }
            } else if (e.key === 'Escape') {
                suggestions.classList.remove('show');
                suggestions.innerHTML = '';
            }
        });

        // Cerrar sugerencias al hacer clic fuera
        document.addEventListener('click', (e) => {
            if (!input.contains(e.target) && !suggestions.contains(e.target)) {
                suggestions.classList.remove('show');
                suggestions.innerHTML = '';
            }
        });
    }

    searchPilotos(query, dataArray) {
        return dataArray
            .filter(piloto => piloto.toLowerCase().includes(query))
            .slice(0, 5) // Máximo 5 resultados
            .sort((a, b) => {
                // Priorizar coincidencias al inicio del nombre
                const aStartsWith = a.toLowerCase().startsWith(query);
                const bStartsWith = b.toLowerCase().startsWith(query);
                if (aStartsWith && !bStartsWith) return -1;
                if (!aStartsWith && bStartsWith) return 1;
                return a.localeCompare(b);
            });
    }

    showSuggestions(suggestionsElement, matches, inputElement) {
        if (matches.length === 0) {
            suggestionsElement.classList.remove('show');
            suggestionsElement.innerHTML = '';
            return;
        }

        const html = matches.map(piloto => 
            `<button type="button" class="suggestion-item" data-value="${piloto}">
                ${piloto}
            </button>`
        ).join('');

        suggestionsElement.innerHTML = html;
        suggestionsElement.classList.add('show');

        // Agregar event listeners a las sugerencias
        suggestionsElement.querySelectorAll('.suggestion-item').forEach(item => {
            item.addEventListener('click', () => {
                inputElement.value = item.dataset.value;
                suggestionsElement.classList.remove('show');
                suggestionsElement.innerHTML = '';
            });
        });
    }

    updateActiveSuggestion(items, activeIndex) {
        items.forEach((item, index) => {
            if (index === activeIndex) {
                item.classList.add('active');
            } else {
                item.classList.remove('active');
            }
        });
    }

    crearVuelo(despegar = false) {
        const form = document.getElementById('formCrearVuelo');
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        const piloto = document.getElementById('inputPiloto').value;
        const tema = document.getElementById('selectTema').value;
        const instructor = document.getElementById('inputInstructor').value;
        const planeador = document.getElementById('selectPlaneador').value;
        const remolcador = document.getElementById('selectRemolcador').value;
        const pilotoRemolcador = document.getElementById('inputPilotoRemolcador').value;

        // Validar que los pilotos existan en las listas
        if (!this.pilotos.includes(piloto)) {
            this.mostrarNotificacion('El piloto seleccionado no es válido', 'danger');
            return;
        }

        // Validar instructor si es requerido
        const temasConInstructor = ['IADC', 'IAVS', 'ADAP', 'READ'];
        if (temasConInstructor.includes(tema)) {
            if (!instructor || !this.instructores.includes(instructor)) {
                this.mostrarNotificacion('El instructor seleccionado no es válido', 'danger');
                return;
            }
        }

        // Validar piloto remolcador
        if (!this.pilotosRemolcadores.includes(pilotoRemolcador)) {
            this.mostrarNotificacion('El piloto remolcador seleccionado no es válido', 'danger');
            return;
        }

        // Solo validar concurrencia si va a despegar inmediatamente
        if (despegar) {
            const datosVuelo = {
                piloto: piloto,
                instructor: instructor || null,
                planeador: planeador,
                remolcador: remolcador,
                pilotoRemolcador: pilotoRemolcador
            };

            // Validar concurrencia de recursos para despegue inmediato
            const erroresConcurrencia = this.validarConcurrenciaRecursos(datosVuelo);
            if (erroresConcurrencia.length > 0) {
                this.mostrarNotificacion(erroresConcurrencia.join('. '), 'danger');
                return;
            }
        }

        const vuelo = {
            id: this.vueloIdCounter++,
            piloto: piloto,
            tema: tema,
            instructor: instructor || null,
            planeador: planeador,
            remolcador: remolcador,
            pilotoRemolcador: pilotoRemolcador,
            estado: despegar ? this.estadosVuelo.DESPEGADO : this.estadosVuelo.CREADO,
            horarios: {
                creacion: new Date(),
                despegue: despegar ? new Date() : null,
                corte: null,
                aterrizajeRemolcador: null,
                aterrizajePlaneador: null
            }
        };

        this.vuelos.push(vuelo);
        this.renderizarVuelos();
        
        // Limpiar formulario
        form.reset();
        this.manejarCambioTema(''); // Reset conditional fields

        // Mostrar notificación
        this.mostrarNotificacion(
            despegar ? 'Vuelo creado y despegado exitosamente!' : 'Vuelo creado exitosamente!',
            'success'
        );
    }

    cambiarEstadoVuelo(vueloId, nuevoEstado, horarioManual = null) {
        const vuelo = this.vuelos.find(v => v.id === vueloId);
        if (!vuelo) return;

        const horaActual = horarioManual ? this.parseTimeToDate(horarioManual) : new Date();

        // Validar concurrencia si es un cambio que afecta disponibilidad de recursos
        if (nuevoEstado === this.estadosVuelo.DESPEGADO) {
            const datosVuelo = {
                piloto: vuelo.piloto,
                instructor: vuelo.instructor,
                planeador: vuelo.planeador,
                remolcador: vuelo.remolcador,
                pilotoRemolcador: vuelo.pilotoRemolcador
            };

            const horariosValidacion = {
                despegue: horaActual,
                aterrizajePlaneador: null // El vuelo está empezando
            };

            // Filtrar el vuelo actual de la validación y solo considerar vuelos en vuelo
            const vuelosOriginales = this.vuelos;
            this.vuelos = this.vuelos.filter(v => v.id !== vueloId);

            const erroresConcurrencia = this.validarConcurrenciaRecursos(datosVuelo, horariosValidacion);
            
            // Restaurar la lista original
            this.vuelos = vuelosOriginales;

            if (erroresConcurrencia.length > 0) {
                this.mostrarNotificacion(erroresConcurrencia.join('. '), 'danger');
                return;
            }
        }

        switch (nuevoEstado) {
            case this.estadosVuelo.DESPEGADO:
                vuelo.estado = nuevoEstado;
                vuelo.horarios.despegue = horaActual;
                break;
            case this.estadosVuelo.CORTADO:
                vuelo.estado = nuevoEstado;
                vuelo.horarios.corte = horaActual;
                break;
            case this.estadosVuelo.ATERRIZAJE_REMOLCADOR:
                vuelo.horarios.aterrizajeRemolcador = horaActual;
                // Verificar si ambos aterrizajes están completados
                if (vuelo.horarios.aterrizajePlaneador) {
                    vuelo.estado = this.estadosVuelo.COMPLETADO;
                } else {
                    vuelo.estado = this.estadosVuelo.ATERRIZAJE_REMOLCADOR;
                }
                break;
            case this.estadosVuelo.ATERRIZAJE_PLANEADOR:
                vuelo.horarios.aterrizajePlaneador = horaActual;
                // Verificar si ambos aterrizajes están completados
                if (vuelo.horarios.aterrizajeRemolcador) {
                    vuelo.estado = this.estadosVuelo.COMPLETADO;
                } else {
                    vuelo.estado = this.estadosVuelo.ATERRIZAJE_PLANEADOR;
                }
                break;
        }

        this.renderizarVuelos();
    }

    parseTimeToDate(timeString) {
        const today = new Date();
        const [hours, minutes] = timeString.split(':');
        today.setHours(parseInt(hours), parseInt(minutes), 0, 0);
        return today;
    }

    renderizarVuelos() {
        const container = document.getElementById('vuelosActivos');
        
        // Si hay una búsqueda activa, no interferir
        if (this.busquedaActiva) {
            return;
        }
        
        if (this.vuelos.length === 0) {
            container.innerHTML = `
                <div class="col-12">
                    <div class="alert alert-info text-center">
                        <i class="bi bi-info-circle"></i>
                        No hay vuelos activos en este momento
                    </div>
                </div>
            `;
            return;
        }

        const vuelosFiltrados = this.filtrarYOrdenarVuelos();

        if (vuelosFiltrados.length === 0) {
            container.innerHTML = `
                <div class="col-12">
                    <div class="alert alert-warning text-center">
                        <i class="bi bi-funnel"></i>
                        No hay vuelos que coincidan con los filtros aplicados
                    </div>
                </div>
            `;
            return;
        }

        if (this.config.modoVista === 'tabla') {
            this.renderizarVistaTabla(container, vuelosFiltrados);
        } else if (this.config.modoVista === 'compacta') {
            this.renderizarVistaCompacta(container, vuelosFiltrados);
        } else {
            this.renderizarVistaTarjetas(container, vuelosFiltrados);
        }
    }

    renderizarVistaCompacta(container, vuelos) {
        let html = '';
        vuelos.forEach(vuelo => {
            html += this.generarTarjetaCompacta(vuelo);
        });
        container.innerHTML = html;
    }

    renderizarVistaTarjetas(container, vuelos) {
        let html = '';
        vuelos.forEach(vuelo => {
            html += this.generarTarjetaGrande(vuelo);
        });
        container.innerHTML = html;
    }

    renderizarVistaTabla(container, vuelos) {
        let html = `
            <div class="col-12">
                <div class="table-responsive">
                    <table class="table table-striped table-hover">
                        <thead class="table-dark">
                            <tr>
                                <th>#</th>
                                <th>Planeador</th>
                                <th>Piloto</th>
                                <th>Inst.</th>
                                <th>Despegue</th>
                                <th>Corte</th>
                                <th>Aterr. R</th>
                                <th>Aterr. P</th>
                                <th>Estado</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
        `;

        vuelos.forEach((vuelo, index) => {
            const matricula = vuelo.planeador.split(' - ')[0];
            const iniciales = vuelo.instructor ? this.obtenerIniciales(vuelo.instructor) : '-';
            const estadoBadge = this.getEstadoBadge(vuelo.estado);
            
            html += `
                <tr data-vuelo-id="${vuelo.id}">
                    <td><strong>${index + 1}</strong></td>
                    <td><span class="matricula-highlight">${matricula}</span></td>
                    <td>${vuelo.piloto}</td>
                    <td>${iniciales}</td>
                    <td>${vuelo.horarios.despegue ? this.formatTime(vuelo.horarios.despegue) : '--:--'}</td>
                    <td>${vuelo.horarios.corte ? this.formatTime(vuelo.horarios.corte) : '--:--'}</td>
                    <td>${vuelo.horarios.aterrizajeRemolcador ? this.formatTime(vuelo.horarios.aterrizajeRemolcador) : '--:--'}</td>
                    <td>${vuelo.horarios.aterrizajePlaneador ? this.formatTime(vuelo.horarios.aterrizajePlaneador) : '--:--'}</td>
                    <td>${estadoBadge}</td>
                    <td>
                        <div class="d-flex gap-1">
                            ${this.generarBotonesEstado(vuelo)}
                        </div>
                    </td>
                </tr>
            `;
        });

        html += `
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        
        container.innerHTML = html;
    }

    obtenerIniciales(nombre) {
        return nombre.split(' ')
            .map(palabra => palabra.charAt(0).toUpperCase())
            .join('.');
    }

    filtrarYOrdenarVuelos() {
        let vuelosFiltrados = [...this.vuelos];

        // Filtrar por estados seleccionados
        vuelosFiltrados = vuelosFiltrados.filter(vuelo => 
            this.config.filtrosEstado.has(vuelo.estado)
        );

        // Ordenar según configuración
        vuelosFiltrados.sort((a, b) => {
            let valorA, valorB;
            
            switch (this.config.ordenamiento) {
                case 'hora':
                    valorA = new Date(a.horarios.creacion);
                    valorB = new Date(b.horarios.creacion);
                    break;
                case 'despegue':
                    // Para ordenar por hora de despegue, usar la fecha de despegue si existe, sino usar una fecha muy antigua para que aparezcan al final
                    valorA = a.horarios.despegue ? new Date(a.horarios.despegue) : new Date('1900-01-01');
                    valorB = b.horarios.despegue ? new Date(b.horarios.despegue) : new Date('1900-01-01');
                    break;
                case 'estado':
                    const ordenEstados = ['CREADO', 'DESPEGADO', 'CORTADO', 'ATERRIZAJE_REMOLCADOR', 'ATERRIZAJE_PLANEADOR', 'COMPLETADO'];
                    valorA = ordenEstados.indexOf(a.estado);
                    valorB = ordenEstados.indexOf(b.estado);
                    break;
                case 'piloto':
                    valorA = a.piloto.toLowerCase();
                    valorB = b.piloto.toLowerCase();
                    break;
                case 'planeador':
                    valorA = a.planeador.toLowerCase();
                    valorB = b.planeador.toLowerCase();
                    break;
                case 'tema':
                    valorA = a.tema.toLowerCase();
                    valorB = b.tema.toLowerCase();
                    break;
                default:
                    return 0;
            }

            // Aplicar dirección del ordenamiento
            if (this.config.direccionOrden === 'asc') {
                return valorA < valorB ? -1 : valorA > valorB ? 1 : 0;
            } else {
                return valorA > valorB ? -1 : valorA < valorB ? 1 : 0;
            }
        });

        return vuelosFiltrados;

        // Agregar event listeners para los botones
        this.agregarEventListenersVuelos();
    }

    // Función para solo ordenar vuelos (sin filtrar)
    ordenarVuelos(vuelos) {
        const vuelosOrdenados = [...vuelos];
        
        vuelosOrdenados.sort((a, b) => {
            let valorA, valorB;
            
            switch (this.config.ordenamiento) {
                case 'hora':
                    valorA = new Date(a.horarios.creacion);
                    valorB = new Date(b.horarios.creacion);
                    break;
                case 'despegue':
                    valorA = a.horarios.despegue ? new Date(a.horarios.despegue) : new Date('1900-01-01');
                    valorB = b.horarios.despegue ? new Date(b.horarios.despegue) : new Date('1900-01-01');
                    break;
                case 'estado':
                    const ordenEstados = ['CREADO', 'DESPEGADO', 'CORTADO', 'ATERRIZAJE_REMOLCADOR', 'ATERRIZAJE_PLANEADOR', 'COMPLETADO'];
                    valorA = ordenEstados.indexOf(a.estado);
                    valorB = ordenEstados.indexOf(b.estado);
                    break;
                case 'piloto':
                    valorA = a.piloto.toLowerCase();
                    valorB = b.piloto.toLowerCase();
                    break;
                case 'planeador':
                    valorA = a.planeador.toLowerCase();
                    valorB = b.planeador.toLowerCase();
                    break;
                case 'tema':
                    valorA = a.tema.toLowerCase();
                    valorB = b.tema.toLowerCase();
                    break;
                default:
                    return 0;
            }

            // Aplicar dirección del ordenamiento
            if (this.config.direccionOrden === 'asc') {
                return valorA < valorB ? -1 : valorA > valorB ? 1 : 0;
            } else {
                return valorA > valorB ? -1 : valorA < valorB ? 1 : 0;
            }
        });

        return vuelosOrdenados;
    }

    generarTarjetaCompacta(vuelo) {
        const estadoClass = this.getEstadoClass(vuelo.estado);
        const estadoBadge = this.getEstadoBadge(vuelo.estado);
        const matricula = vuelo.planeador.split(' - ')[0];
        
        return `
            <div class="col-12">
                <div class="card vuelo-card ${estadoClass}" data-vuelo-id="${vuelo.id}">
                    <div class="card-body">
                        <div class="row align-items-center">
                            <div class="col-md-3">
                                <div class="d-flex align-items-center">
                                    <div class="me-3">
                                        <span class="matricula-highlight">${matricula}</span>
                                        <br>
                                        <small class="text-muted">${vuelo.piloto}</small>
                                        ${vuelo.instructor ? `<br><small class="text-info">Inst: ${vuelo.instructor}</small>` : ''}
                                    </div>
                                </div>
                            </div>
                            <div class="col-md-4">
                                <div class="timeline">
                                    ${this.generarTimeline(vuelo)}
                                </div>
                            </div>
                            <div class="col-md-3">
                                <div class="text-center">
                                    ${estadoBadge}
                                    <br>
                                    <small class="badge bg-secondary mt-1">${vuelo.tema}</small>
                                </div>
                            </div>
                            <div class="col-md-2">
                                <div class="d-flex flex-wrap gap-1 justify-content-end">
                                    ${this.generarBotonesEstado(vuelo)}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    generarTarjetaGrande(vuelo) {
        const estadoClass = this.getEstadoClass(vuelo.estado);
        const estadoBadge = this.getEstadoBadge(vuelo.estado);
        const matricula = vuelo.planeador.split(' - ')[0];
        const modeloPlaneador = vuelo.planeador.split(' - ')[1] || '';
        
        return `
            <div class="col-lg-6 col-xl-4 mb-4">
                <div class="card h-100 vuelo-card-grande ${estadoClass}" data-vuelo-id="${vuelo.id}">
                    <!-- Encabezado -->
                    <div class="card-header bg-primary text-white">
                        <div class="d-flex justify-content-between align-items-center">
                            <div>
                                <h5 class="mb-0">
                                    <i class="bi bi-airplane-engines"></i>
                                    <span class="matricula-highlight-grande">${matricula}</span>
                                </h5>
                                <small>${modeloPlaneador}</small>
                            </div>
                            <div class="text-end">
                                ${estadoBadge}
                            </div>
                        </div>
                    </div>
                    
                    <!-- Cuerpo -->
                    <div class="card-body">
                        <div class="row mb-3">
                            <div class="col-12">
                                <h6 class="text-primary">
                                    <i class="bi bi-person"></i> Información del Vuelo
                                </h6>
                                <p class="mb-2">
                                    <strong>Piloto:</strong> ${vuelo.piloto}<br>
                                    ${vuelo.instructor ? `<strong>Instructor:</strong> ${vuelo.instructor}<br>` : ''}
                                    <strong>Tema:</strong> <span class="badge bg-secondary">${vuelo.tema}</span><br>
                                    <strong>Remolcador:</strong> ${vuelo.remolcador}<br>
                                    <strong>Piloto Remolc.:</strong> ${vuelo.pilotoRemolcador}
                                </p>
                            </div>
                        </div>
                        
                        <div class="row">
                            <div class="col-12">
                                <h6 class="text-success">
                                    <i class="bi bi-clock"></i> Timeline del Vuelo
                                </h6>
                                <div class="timeline-grande">
                                    <div class="row g-2">
                                        <div class="col-6">
                                            <div class="timeline-item">
                                                <div class="timeline-icon bg-primary">
                                                    <i class="bi bi-plus-circle"></i>
                                                </div>
                                                <div class="timeline-content">
                                                    <small class="text-muted">Creación</small>
                                                    <div class="fw-bold">${this.formatTime(vuelo.horarios.creacion)}</div>
                                                </div>
                                            </div>
                                        </div>
                                        <div class="col-6">
                                            <div class="timeline-item">
                                                <div class="timeline-icon ${vuelo.horarios.despegue ? 'bg-success' : 'bg-light'}">
                                                    <i class="bi bi-arrow-up"></i>
                                                </div>
                                                <div class="timeline-content">
                                                    <small class="text-muted">Despegue</small>
                                                    <div class="fw-bold">
                                                        ${vuelo.horarios.despegue ? this.formatTime(vuelo.horarios.despegue) : '--:--'}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                        <div class="col-6">
                                            <div class="timeline-item">
                                                <div class="timeline-icon ${vuelo.horarios.corte ? 'bg-warning' : 'bg-light'}">
                                                    <i class="bi bi-scissors"></i>
                                                </div>
                                                <div class="timeline-content">
                                                    <small class="text-muted">Corte</small>
                                                    <div class="fw-bold">
                                                        ${vuelo.horarios.corte ? this.formatTime(vuelo.horarios.corte) : '--:--'}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                        <div class="col-6">
                                            <div class="timeline-item">
                                                <div class="timeline-icon ${vuelo.horarios.aterrizajeRemolcador ? 'bg-info' : 'bg-light'}">
                                                    <i class="bi bi-arrow-down"></i>
                                                </div>
                                                <div class="timeline-content">
                                                    <small class="text-muted">Aterr. Remolc.</small>
                                                    <div class="fw-bold">
                                                        ${vuelo.horarios.aterrizajeRemolcador ? this.formatTime(vuelo.horarios.aterrizajeRemolcador) : '--:--'}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                        <div class="col-12">
                                            <div class="timeline-item">
                                                <div class="timeline-icon ${vuelo.horarios.aterrizajePlaneador ? 'bg-danger' : 'bg-light'}">
                                                    <i class="bi bi-arrow-down-circle"></i>
                                                </div>
                                                <div class="timeline-content">
                                                    <small class="text-muted">Aterrizaje Planeador</small>
                                                    <div class="fw-bold">
                                                        ${vuelo.horarios.aterrizajePlaneador ? this.formatTime(vuelo.horarios.aterrizajePlaneador) : '--:--'}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <!-- Pie - Acciones -->
                    ${this.generarPieTarjeta(vuelo)}
                </div>
            </div>
        `;
    }

    generarPieTarjeta(vuelo) {
        const botones = this.generarBotonesEstado(vuelo);
        
        if (vuelo.estado === this.estadosVuelo.COMPLETADO) {
            return `
                <div class="card-footer bg-light text-center">
                    <span class="badge bg-success fs-6">
                        <i class="bi bi-check-circle"></i> Vuelo Completado
                    </span>
                </div>
            `;
        }
        
        if (botones.trim() === '') {
            return '';
        }
        
        return `
            <div class="card-footer bg-light">
                <div class="d-flex flex-wrap gap-2 justify-content-center">
                    ${botones}
                </div>
            </div>
        `;
    }

    generarTimeline(vuelo) {
        const horarios = vuelo.horarios;
        
        return `
            <div class="table-responsive">
                <table class="table table-sm table-borderless mb-0">
                    <thead>
                        <tr class="text-center">
                            <td class="px-1">
                                <small class="d-flex align-items-center justify-content-center">
                                    <i class="bi bi-arrow-up me-1"></i>
                                    <span class="d-none d-md-inline">Despegue</span>
                                    <span class="d-md-none">Desp.</span>
                                </small>
                            </td>
                            <td class="px-1">
                                <small class="d-flex align-items-center justify-content-center">
                                    <i class="bi bi-scissors me-1"></i>
                                    <span>Corte</span>
                                </small>
                            </td>
                            <td class="px-1">
                                <small class="d-flex align-items-center justify-content-center">
                                    <i class="bi bi-arrow-down me-1"></i>
                                    <span class="d-none d-md-inline">Aterr. R</span>
                                    <span class="d-md-none">A.R</span>
                                </small>
                            </td>
                            <td class="px-1">
                                <small class="d-flex align-items-center justify-content-center">
                                    <i class="bi bi-arrow-down-circle me-1"></i>
                                    <span class="d-none d-md-inline">Aterr. P</span>
                                    <span class="d-md-none">A.P</span>
                                </small>
                            </td>
                        </tr>
                    </thead>
                    <tbody>
                        <tr class="text-center">
                            <td class="px-1">
                                ${horarios.despegue 
                                    ? `<span class="horario-badge">${this.formatTime(horarios.despegue)}</span>` 
                                    : '<span class="badge bg-light text-muted">--:--</span>'
                                }
                            </td>
                            <td class="px-1">
                                ${horarios.corte 
                                    ? `<span class="horario-badge">${this.formatTime(horarios.corte)}</span>` 
                                    : '<span class="badge bg-light text-muted">--:--</span>'
                                }
                            </td>
                            <td class="px-1">
                                ${horarios.aterrizajeRemolcador 
                                    ? `<span class="horario-badge">${this.formatTime(horarios.aterrizajeRemolcador)}</span>` 
                                    : '<span class="badge bg-light text-muted">--:--</span>'
                                }
                            </td>
                            <td class="px-1">
                                ${horarios.aterrizajePlaneador 
                                    ? `<span class="horario-badge">${this.formatTime(horarios.aterrizajePlaneador)}</span>` 
                                    : '<span class="badge bg-light text-muted">--:--</span>'
                                }
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        `;
    }

    generarBotonesEstado(vuelo) {
        const botones = [];

        switch (vuelo.estado) {
            case this.estadosVuelo.CREADO:
                botones.push(this.crearBotonConDropdown('Despegar', 'success', vuelo.id, this.estadosVuelo.DESPEGADO, 'arrow-up'));
                break;

            case this.estadosVuelo.DESPEGADO:
                botones.push(this.crearBotonConDropdown('Cortar', 'warning', vuelo.id, this.estadosVuelo.CORTADO, 'scissors'));
                break;

            case this.estadosVuelo.CORTADO:
                // Mostrar botón de aterrizaje remolcador solo si no ha aterrizado
                if (!vuelo.horarios.aterrizajeRemolcador) {
                    botones.push(this.crearBotonConDropdown('Aterr. Remolc.', 'info', vuelo.id, this.estadosVuelo.ATERRIZAJE_REMOLCADOR, 'arrow-down'));
                }
                // Mostrar botón de aterrizaje planeador solo si no ha aterrizado
                if (!vuelo.horarios.aterrizajePlaneador) {
                    botones.push(this.crearBotonConDropdown('Aterr. Planeador', 'danger', vuelo.id, this.estadosVuelo.ATERRIZAJE_PLANEADOR, 'arrow-down-circle'));
                }
                break;

            case this.estadosVuelo.ATERRIZAJE_REMOLCADOR:
                // Solo mostrar botón de aterrizaje planeador si no ha aterrizado
                if (!vuelo.horarios.aterrizajePlaneador) {
                    botones.push(this.crearBotonConDropdown('Aterr. Planeador', 'danger', vuelo.id, this.estadosVuelo.ATERRIZAJE_PLANEADOR, 'arrow-down-circle'));
                }
                break;

            case this.estadosVuelo.ATERRIZAJE_PLANEADOR:
                // Solo mostrar botón de aterrizaje remolcador si no ha aterrizado
                if (!vuelo.horarios.aterrizajeRemolcador) {
                    botones.push(this.crearBotonConDropdown('Aterr. Remolc.', 'info', vuelo.id, this.estadosVuelo.ATERRIZAJE_REMOLCADOR, 'arrow-down'));
                }
                break;

            case this.estadosVuelo.COMPLETADO:
                botones.push('<span class="badge bg-success"><i class="bi bi-check-circle"></i> Completado</span>');
                break;
        }

        return botones.join('');
    }

    crearBotonConDropdown(texto, color, vueloId, estado, icono) {
        return `
            <div class="btn-group" role="group" aria-label="Button group with nested dropdown">
                <button type="button" class="btn btn-${color} btn-estado btn-sm" 
                        onclick="sistemaVuelos.cambiarEstadoVuelo(${vueloId}, '${estado}')">
                    <i class="bi bi-${icono}"></i> ${texto}
                </button>
                <div class="btn-group" role="group">
                    <button type="button" class="btn btn-${color} btn-sm dropdown-toggle" 
                            data-bs-toggle="dropdown" aria-expanded="false">
                        <span class="visually-hidden">Toggle Dropdown</span>
                    </button>
                    <ul class="dropdown-menu">
                        <li>
                            <a class="dropdown-item" href="#" 
                               onclick="sistemaVuelos.abrirModalHorario(${vueloId}, '${estado}')">
                                <i class="bi bi-clock"></i> Establecer horario manualmente
                            </a>
                        </li>
                    </ul>
                </div>
            </div>
        `;
    }

    getEstadoClass(estado) {
        const clases = {
            [this.estadosVuelo.CREADO]: 'estado-esperando',
            [this.estadosVuelo.DESPEGADO]: 'estado-en-vuelo',
            [this.estadosVuelo.CORTADO]: 'estado-proceso-aterrizaje',
            [this.estadosVuelo.ATERRIZAJE_REMOLCADOR]: 'estado-proceso-aterrizaje',
            [this.estadosVuelo.ATERRIZAJE_PLANEADOR]: 'estado-proceso-aterrizaje',
            [this.estadosVuelo.COMPLETADO]: 'estado-finalizado'
        };
        return clases[estado] || '';
    }

    getEstadoBadge(estado) {
        const badges = {
            [this.estadosVuelo.CREADO]: '<span class="badge bg-primary estado-badge">Creado</span>',
            [this.estadosVuelo.DESPEGADO]: '<span class="badge bg-success estado-badge">En Vuelo</span>',
            [this.estadosVuelo.CORTADO]: '<span class="badge bg-warning estado-badge">Cortado</span>',
            [this.estadosVuelo.ATERRIZAJE_REMOLCADOR]: '<span class="badge bg-info estado-badge">Remolc. Aterrizado</span>',
            [this.estadosVuelo.ATERRIZAJE_PLANEADOR]: '<span class="badge bg-orange estado-badge">Planeador Aterrizado</span>',
            [this.estadosVuelo.COMPLETADO]: '<span class="badge bg-dark estado-badge">Completado</span>'
        };
        return badges[estado] || '';
    }

    agregarEventListenersVuelos() {
        // Los event listeners ya están agregados inline en el HTML generado
        // Esta función se puede usar para event listeners adicionales si es necesario
    }

    abrirModalHorario(vueloId, estado) {
        this.modalVueloId = vueloId;
        this.modalEstado = estado;
        
        // Establecer hora actual como default
        const now = new Date();
        const timeString = now.toTimeString().substring(0, 5);
        document.getElementById('inputHorario').value = timeString;
        
        const modal = new bootstrap.Modal(document.getElementById('modalHorario'));
        modal.show();
    }

    confirmarHorarioManual() {
        const horario = document.getElementById('inputHorario').value;
        if (!horario) {
            this.mostrarNotificacion('Por favor, ingrese un horario válido', 'warning');
            return;
        }

        // Buscar el vuelo y validar orden cronológico
        const vuelo = this.vuelos.find(v => v.id === this.modalVueloId);
        if (!vuelo) {
            this.mostrarNotificacion('Error: Vuelo no encontrado', 'danger');
            return;
        }

        // Validar orden cronológico
        const errores = this.validarHorarioManual(vuelo, this.modalEstado, horario);
        if (errores.length > 0) {
            this.mostrarNotificacion(errores.join('. '), 'danger');
            return;
        }

        // Si la validación es exitosa, cambiar el estado
        this.cambiarEstadoVuelo(this.modalVueloId, this.modalEstado, horario);
        const modal = bootstrap.Modal.getInstance(document.getElementById('modalHorario'));
        modal.hide();
        
        this.mostrarNotificacion('Horario establecido correctamente', 'success');
    }

    prepararModalVueloCompleto() {
        const form = document.getElementById('formCrearVuelo');
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        // Obtener datos del formulario principal
        const piloto = document.getElementById('inputPiloto').value;
        const tema = document.getElementById('selectTema').value;
        const instructor = document.getElementById('inputInstructor').value;
        const planeador = document.getElementById('selectPlaneador').value;
        const remolcador = document.getElementById('selectRemolcador').value;
        const pilotoRemolcador = document.getElementById('inputPilotoRemolcador').value;

        // Validar que los pilotos existan en las listas
        if (!this.pilotos.includes(piloto)) {
            this.mostrarNotificacion('El piloto seleccionado no es válido', 'danger');
            return;
        }

        // Validar instructor si es requerido
        const temasConInstructor = ['IADC', 'IAVS', 'ADAP', 'READ'];
        if (temasConInstructor.includes(tema)) {
            if (!instructor || !this.instructores.includes(instructor)) {
                this.mostrarNotificacion('El instructor seleccionado no es válido', 'danger');
                return;
            }
        }

        // Validar piloto remolcador
        if (!this.pilotosRemolcadores.includes(pilotoRemolcador)) {
            this.mostrarNotificacion('El piloto remolcador seleccionado no es válido', 'danger');
            return;
        }

        // Rellenar datos en el modal
        document.getElementById('pilotoCompleto').textContent = piloto;
        document.getElementById('temaCompleto').textContent = tema;
        document.getElementById('planeadorCompleto').textContent = planeador;
        document.getElementById('remolcadorCompleto').textContent = remolcador;
        document.getElementById('pilotoRemolcadorCompleto').textContent = pilotoRemolcador;

        // Mostrar/ocultar instructor
        const instructorDiv = document.getElementById('instructorCompletoDiv');
        if (instructor) {
            document.getElementById('instructorCompleto').textContent = instructor;
            instructorDiv.classList.remove('d-none');
        } else {
            instructorDiv.classList.add('d-none');
        }

        // Establecer horarios por defecto (hora actual para creación, otros en secuencia)
        const ahora = new Date();
        const horaActual = this.formatTimeForInput(ahora);
        
        document.getElementById('horaCreacion').value = horaActual;

        // Agregar event listeners para calcular duración
        this.setupDuracionCalculator();

        // Abrir el modal solo si la validación fue exitosa
        const modal = new bootstrap.Modal(document.getElementById('modalVueloCompleto'));
        modal.show();
    }

    setupDuracionCalculator() {
        const inputs = ['horaCreacion', 'horaDespegue', 'horaCorte', 'horaAterrizajeRemolcador', 'horaAterrizajePlaneador'];
        inputs.forEach(inputId => {
            const input = document.getElementById(inputId);
            input.addEventListener('change', () => {
                this.calcularDuracion();
                this.validarHorariosModalEnTiempoReal();
            });
            input.addEventListener('input', () => {
                this.validarHorariosModalEnTiempoReal();
            });
        });
        
        // Calcular duración inicial
        this.calcularDuracion();
    }

    validarHorariosModalEnTiempoReal() {
        const horaCreacion = document.getElementById('horaCreacion').value;
        const horaDespegue = document.getElementById('horaDespegue').value;
        const horaCorte = document.getElementById('horaCorte').value;
        const horaAterrizajeRemolcador = document.getElementById('horaAterrizajeRemolcador').value;
        const horaAterrizajePlaneador = document.getElementById('horaAterrizajePlaneador').value;

        const horarios = {
            creacion: horaCreacion,
            despegue: horaDespegue,
            corte: horaCorte,
            aterrizajeRemolcador: horaAterrizajeRemolcador,
            aterrizajePlaneador: horaAterrizajePlaneador
        };

        const errores = this.validarOrdenCronologico(horarios);
        
        // Solo validar concurrencia si el vuelo va a ser creado como completo (ya despegado)
        // No validar concurrencia para la validación en tiempo real, solo para el orden cronológico
        // La concurrencia se validará al momento de confirmar la creación
        
        // Mostrar/ocultar alertas de error
        let alertaError = document.getElementById('alertaErrorHorarios');
        if (errores.length > 0) {
            if (!alertaError) {
                alertaError = document.createElement('div');
                alertaError.id = 'alertaErrorHorarios';
                alertaError.className = 'alert alert-danger mt-3';
                alertaError.innerHTML = '<i class="bi bi-exclamation-triangle"></i> <strong>Errores detectados:</strong><ul class="mb-0 mt-2"></ul>';
                
                const modalBody = document.querySelector('#modalVueloCompleto .modal-body');
                modalBody.appendChild(alertaError);
            }
            
            const lista = alertaError.querySelector('ul');
            lista.innerHTML = errores.map(error => `<li>${error}</li>`).join('');
            alertaError.style.display = 'block';
            
            // Deshabilitar botón de confirmar
            document.getElementById('btnConfirmarVueloCompleto').disabled = true;
        } else {
            if (alertaError) {
                alertaError.style.display = 'none';
            }
            // Habilitar botón de confirmar
            document.getElementById('btnConfirmarVueloCompleto').disabled = false;
        }
    }

    calcularDuracion() {
        const despegue = document.getElementById('horaDespegue').value;
        const aterrizajePlaneador = document.getElementById('horaAterrizajePlaneador').value;
        
        if (despegue && aterrizajePlaneador) {
            const tiempoDespegue = this.parseTimeToMinutes(despegue);
            const tiempoAterrizaje = this.parseTimeToMinutes(aterrizajePlaneador);
            
            let duracionMinutos = tiempoAterrizaje - tiempoDespegue;
            
            // Manejar caso de vuelo que cruza medianoche
            if (duracionMinutos < 0) {
                duracionMinutos += 24 * 60; // Agregar 24 horas
            }
            
            const horas = Math.floor(duracionMinutos / 60);
            const minutos = duracionMinutos % 60;
            
            const duracionTexto = `${horas}h ${minutos}m`;
            document.getElementById('duracionTexto').innerHTML = `
                <strong>${duracionTexto}</strong> 
                <small class="text-muted">(de ${despegue} a ${aterrizajePlaneador})</small>
            `;
            document.getElementById('duracionInfo').classList.remove('d-none');
        } else {
            document.getElementById('duracionInfo').classList.add('d-none');
        }
    }

    parseTimeToMinutes(timeString) {
        const [hours, minutes] = timeString.split(':').map(Number);
        return hours * 60 + minutes;
    }

    formatTimeForInput(date) {
        const hours = date.getHours().toString().padStart(2, '0');
        const minutes = date.getMinutes().toString().padStart(2, '0');
        return `${hours}:${minutes}`;
    }

    // Validar que los horarios sigan el orden cronológico correcto
    validarOrdenCronologico(horarios) {
        const errores = [];
        
        // Convertir horarios a minutos para comparación
        const tiempos = {};
        for (const [evento, hora] of Object.entries(horarios)) {
            if (hora) {
                tiempos[evento] = this.parseTimeToMinutes(hora);
            }
        }

        // Validaciones de orden cronológico
        // El despegue SÍ puede ser anterior a la creación (vuelos creados retroactivamente)
        
        if (tiempos.corte && tiempos.despegue && tiempos.corte < tiempos.despegue) {
            errores.push('El corte no puede ser anterior al despegue');
        }

        if (tiempos.aterrizajeRemolcador && tiempos.despegue && tiempos.aterrizajeRemolcador < tiempos.despegue) {
            errores.push('El aterrizaje del remolcador no puede ser anterior al despegue');
        }

        if (tiempos.aterrizajePlaneador && tiempos.despegue && tiempos.aterrizajePlaneador < tiempos.despegue) {
            errores.push('El aterrizaje del planeador no puede ser anterior al despegue');
        }

        if (tiempos.aterrizajePlaneador && tiempos.corte && tiempos.aterrizajePlaneador < tiempos.corte) {
            errores.push('El aterrizaje del planeador no puede ser anterior al corte');
        }

        return errores;
    }

    // Validar horario manual para un vuelo específico
    validarHorarioManual(vuelo, nuevoEstado, nuevoHorario) {
        const errores = [];
        const tiempoNuevo = this.parseTimeToMinutes(nuevoHorario);

        // Obtener horarios existentes del vuelo
        const horarios = vuelo.horarios;

        switch (nuevoEstado) {
            case this.estadosVuelo.DESPEGADO:
                // El despegue puede ser anterior a la creación (vuelos registrados retroactivamente)
                break;

            case this.estadosVuelo.CORTADO:
                if (horarios.despegue) {
                    const tiempoDespegue = this.parseTimeToMinutes(this.formatTimeForInput(horarios.despegue));
                    if (tiempoNuevo < tiempoDespegue) {
                        errores.push('El corte no puede ser anterior al despegue');
                    }
                }
                break;

            case this.estadosVuelo.ATERRIZAJE_REMOLCADOR:
                if (horarios.despegue) {
                    const tiempoDespegue = this.parseTimeToMinutes(this.formatTimeForInput(horarios.despegue));
                    if (tiempoNuevo < tiempoDespegue) {
                        errores.push('El aterrizaje del remolcador no puede ser anterior al despegue');
                    }
                }
                break;

            case this.estadosVuelo.ATERRIZAJE_PLANEADOR:
                if (horarios.despegue) {
                    const tiempoDespegue = this.parseTimeToMinutes(this.formatTimeForInput(horarios.despegue));
                    if (tiempoNuevo < tiempoDespegue) {
                        errores.push('El aterrizaje del planeador no puede ser anterior al despegue');
                    }
                }
                if (horarios.corte) {
                    const tiempoCorte = this.parseTimeToMinutes(this.formatTimeForInput(horarios.corte));
                    if (tiempoNuevo < tiempoCorte) {
                        errores.push('El aterrizaje del planeador no puede ser anterior al corte');
                    }
                }
                break;
        }

        return errores;
    }

    // Validar concurrencia de recursos (pilotos, planeadores, remolcadores)
    validarConcurrenciaRecursos(datosVuelo, horariosVuelo = null) {
        const errores = [];
        
        // Si no se proporcionan horarios, usar los actuales
        const horarios = horariosVuelo || {
            despegue: new Date(),
            aterrizajePlaneador: null
        };

        // 1. Validar que piloto ≠ instructor ≠ piloto remolcador
        if (datosVuelo.piloto === datosVuelo.instructor && datosVuelo.instructor) {
            errores.push('El piloto no puede ser su propio instructor');
        }
        
        if (datosVuelo.piloto === datosVuelo.pilotoRemolcador) {
            errores.push('El piloto no puede ser el mismo que el piloto remolcador');
        }
        
        if (datosVuelo.instructor && datosVuelo.instructor === datosVuelo.pilotoRemolcador) {
            errores.push('El instructor no puede ser el mismo que el piloto remolcador');
        }

        // 2. Validar disponibilidad de recursos en vuelos activos
        const conflictosRecursos = this.verificarDisponibilidadRecursos(datosVuelo, horarios);
        errores.push(...conflictosRecursos);

        return errores;
    }

    // Verificar si los recursos están disponibles en el horario especificado
    verificarDisponibilidadRecursos(datosVuelo, horarios) {
        const errores = [];
        const horaInicio = horarios.despegue;
        const horaFin = horarios.aterrizajePlaneador;

        // Solo considerar vuelos que realmente están ocupando recursos
        // (despegados pero no completados)
        const vuelosEnVuelo = this.vuelos.filter(vuelo => 
            vuelo.estado !== this.estadosVuelo.COMPLETADO && 
            vuelo.estado !== this.estadosVuelo.CREADO && // Los vuelos CREADOS no ocupan recursos
            vuelo.horarios.despegue // Solo vuelos que ya despegaron
        );

        for (const vueloExistente of vuelosEnVuelo) {
            // Verificar solapamiento de horarios para pilotos y planeador
            if (this.hayConflictoHorarios(vueloExistente, horaInicio, horaFin)) {
                // Verificar conflictos de pilotos
                if (vueloExistente.piloto === datosVuelo.piloto) {
                    errores.push(`El piloto ${datosVuelo.piloto} ya está volando en otro vuelo`);
                }
                
                if (datosVuelo.instructor && vueloExistente.piloto === datosVuelo.instructor) {
                    errores.push(`${datosVuelo.instructor} está volando como piloto en otro vuelo`);
                }
                
                if (vueloExistente.instructor === datosVuelo.piloto) {
                    errores.push(`El piloto ${datosVuelo.piloto} está actuando como instructor en otro vuelo`);
                }
                
                if (datosVuelo.instructor && vueloExistente.instructor === datosVuelo.instructor) {
                    errores.push(`El instructor ${datosVuelo.instructor} ya está volando en otro vuelo`);
                }

                // Verificar conflictos de planeador
                if (vueloExistente.planeador === datosVuelo.planeador) {
                    errores.push(`El planeador ${datosVuelo.planeador} ya está en uso en otro vuelo`);
                }
            }

            // Verificar conflictos específicos del remolcador y piloto remolcador
            if (this.hayConflictoHorariosRemolcador(vueloExistente, horaInicio, horaFin)) {
                if (vueloExistente.pilotoRemolcador === datosVuelo.piloto) {
                    errores.push(`El piloto ${datosVuelo.piloto} está volando como piloto remolcador en otro vuelo`);
                }
                
                if (datosVuelo.instructor && vueloExistente.pilotoRemolcador === datosVuelo.instructor) {
                    errores.push(`${datosVuelo.instructor} está volando como piloto remolcador en otro vuelo`);
                }
                
                if (vueloExistente.pilotoRemolcador === datosVuelo.pilotoRemolcador) {
                    errores.push(`El piloto remolcador ${datosVuelo.pilotoRemolcador} ya está volando en otro vuelo`);
                }

                if (vueloExistente.remolcador === datosVuelo.remolcador) {
                    errores.push(`El remolcador ${datosVuelo.remolcador} ya está en uso en otro vuelo`);
                }
            }
        }

        return errores;
    }

    // Verificar si hay conflicto de horarios entre vuelos
    hayConflictoHorarios(vueloExistente, nuevaHoraInicio, nuevaHoraFin) {
        const vueloInicio = vueloExistente.horarios.despegue;
        const vueloFin = vueloExistente.horarios.aterrizajePlaneador;

        // Si el vuelo existente no ha despegado aún, no hay conflicto
        if (!vueloInicio) return false;

        // Si el vuelo existente ya aterrizó, no hay conflicto
        if (vueloFin) return false;

        // Para vuelos en progreso (despegados pero no aterrizados)
        // hay conflicto si el nuevo vuelo empieza antes de que termine el existente
        if (nuevaHoraFin) {
            // Vuelo completo: verificar solapamiento
            return !(nuevaHoraFin <= vueloInicio || nuevaHoraInicio >= (vueloFin || new Date('2099-12-31')));
        } else {
            // Vuelo que se está creando: conflicto si el vuelo existente está en curso
            return true;
        }
    }

    // Verificar si hay conflicto de horarios específicamente para el remolcador y piloto remolcador
    hayConflictoHorariosRemolcador(vueloExistente, nuevaHoraInicio, nuevaHoraFin) {
        const vueloInicio = vueloExistente.horarios.despegue;
        const remolcadorFin = vueloExistente.horarios.aterrizajeRemolcador; // El remolcador se libera cuando aterriza

        // Si el vuelo existente no ha despegado aún, no hay conflicto
        if (!vueloInicio) return false;

        // Si el remolcador ya aterrizó, no hay conflicto
        if (remolcadorFin) return false;

        // Para vuelos en progreso (despegados pero el remolcador no ha aterrizado)
        // hay conflicto si el nuevo vuelo empieza antes de que el remolcador aterrice
        if (nuevaHoraFin) {
            // Vuelo completo: verificar solapamiento
            return !(nuevaHoraFin <= vueloInicio || nuevaHoraInicio >= (remolcadorFin || new Date('2099-12-31')));
        } else {
            // Vuelo que se está creando: conflicto si el remolcador existente está en curso
            return true;
        }
    }

    crearVueloCompleto() {
        // Validar horarios
        const horaCreacion = document.getElementById('horaCreacion').value;
        const horaDespegue = document.getElementById('horaDespegue').value;
        const horaCorte = document.getElementById('horaCorte').value;
        const horaAterrizajeRemolcador = document.getElementById('horaAterrizajeRemolcador').value;
        const horaAterrizajePlaneador = document.getElementById('horaAterrizajePlaneador').value;

        if (!horaCreacion || !horaDespegue || !horaCorte || !horaAterrizajeRemolcador || !horaAterrizajePlaneador) {
            this.mostrarNotificacion('Por favor, complete todos los horarios', 'warning');
            return;
        }

        // Validar orden cronológico de los horarios
        const horarios = {
            creacion: horaCreacion,
            despegue: horaDespegue,
            corte: horaCorte,
            aterrizajeRemolcador: horaAterrizajeRemolcador,
            aterrizajePlaneador: horaAterrizajePlaneador
        };

        const errores = this.validarOrdenCronologico(horarios);
        if (errores.length > 0) {
            this.mostrarNotificacion(errores.join('. '), 'danger');
            return;
        }

        // Obtener datos del formulario
        const piloto = document.getElementById('inputPiloto').value;
        const tema = document.getElementById('selectTema').value;
        const instructor = document.getElementById('inputInstructor').value;
        const planeador = document.getElementById('selectPlaneador').value;
        const remolcador = document.getElementById('selectRemolcador').value;
        const pilotoRemolcador = document.getElementById('inputPilotoRemolcador').value;

        // Datos del vuelo para validación
        const datosVuelo = {
            piloto: piloto,
            instructor: instructor || null,
            planeador: planeador,
            remolcador: remolcador,
            pilotoRemolcador: pilotoRemolcador
        };

        // Horarios del vuelo completo
        const horariosCompletos = {
            despegue: this.parseTimeToDate(horaDespegue),
            aterrizajePlaneador: this.parseTimeToDate(horaAterrizajePlaneador)
        };

        // Validar concurrencia de recursos
        const erroresConcurrencia = this.validarConcurrenciaRecursos(datosVuelo, horariosCompletos);
        if (erroresConcurrencia.length > 0) {
            this.mostrarNotificacion(erroresConcurrencia.join('. '), 'danger');
            return;
        }

        // Crear vuelo con horarios personalizados
        const vuelo = {
            id: this.vueloIdCounter++,
            piloto: piloto,
            tema: tema,
            instructor: instructor || null,
            planeador: planeador,
            remolcador: remolcador,
            pilotoRemolcador: pilotoRemolcador,
            estado: this.estadosVuelo.COMPLETADO,
            horarios: {
                creacion: this.parseTimeToDate(horaCreacion),
                despegue: this.parseTimeToDate(horaDespegue),
                corte: this.parseTimeToDate(horaCorte),
                aterrizajeRemolcador: this.parseTimeToDate(horaAterrizajeRemolcador),
                aterrizajePlaneador: this.parseTimeToDate(horaAterrizajePlaneador)
            }
        };

        this.vuelos.push(vuelo);
        this.renderizarVuelos();

        // Limpiar formulario principal
        const form = document.getElementById('formCrearVuelo');
        form.reset();
        this.manejarCambioTema('');

        // Cerrar modal
        const modal = bootstrap.Modal.getInstance(document.getElementById('modalVueloCompleto'));
        modal.hide();

        // Mostrar notificación
        this.mostrarNotificacion('¡Vuelo completo creado exitosamente!', 'success');
    }

    formatTime(date) {
        return date.toLocaleTimeString('es-AR', { 
            hour: '2-digit', 
            minute: '2-digit',
            hour12: false
        });
    }

    mostrarNotificacion(mensaje, tipo) {
        // Crear notificación toast
        const toastContainer = document.querySelector('.toast-container') || this.crearToastContainer();
        
        const toast = document.createElement('div');
        toast.className = `toast align-items-center text-white bg-${tipo} border-0`;
        toast.setAttribute('role', 'alert');
        toast.innerHTML = `
            <div class="d-flex">
                <div class="toast-body">
                    ${mensaje}
                </div>
                <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
            </div>
        `;

        toastContainer.appendChild(toast);
        const bsToast = new bootstrap.Toast(toast);
        bsToast.show();

        // Remover toast después de que se oculte
        toast.addEventListener('hidden.bs.toast', () => {
            toast.remove();
        });
    }

    crearToastContainer() {
        const container = document.createElement('div');
        container.className = 'toast-container position-fixed bottom-0 end-0 p-3';
        document.body.appendChild(container);
        return container;
    }

    // Event listeners para el sistema de búsqueda
    bindSearchEvents() {
        const inputBusqueda = document.getElementById('inputBusqueda');
        const btnLimpiarBusqueda = document.getElementById('btnLimpiarBusqueda');
        const radioButtons = document.querySelectorAll('input[name="tipoBusqueda"]');

        // Variable para almacenar el estado de búsqueda
        this.busquedaActiva = false;
        this.terminoBusqueda = '';
        this.tipoBusqueda = 'piloto';

        // Event listener para el input de búsqueda
        inputBusqueda.addEventListener('input', (e) => {
            this.terminoBusqueda = e.target.value.toLowerCase().trim();
            this.actualizarBusqueda();
        });

        // Event listeners para los radio buttons
        radioButtons.forEach(radio => {
            radio.addEventListener('change', (e) => {
                this.tipoBusqueda = e.target.value;
                this.actualizarBusqueda();
            });
        });

        // Event listener para limpiar búsqueda
        btnLimpiarBusqueda.addEventListener('click', () => {
            this.limpiarBusqueda();
        });

        // Limpiar búsqueda al cerrar modal
        document.getElementById('modalBusqueda').addEventListener('hidden.bs.modal', () => {
            this.limpiarBusqueda();
        });
    }

    // Actualizar la búsqueda en tiempo real
    actualizarBusqueda() {
        const resultadosContainer = document.getElementById('resultadosBusqueda');
        
        if (!this.terminoBusqueda) {
            this.busquedaActiva = false;
            resultadosContainer.innerHTML = `
                <div class="text-muted text-center py-3">
                    <i class="bi bi-search"></i>
                    <p class="mb-0 mt-2">Escriba algo para comenzar la búsqueda</p>
                </div>
            `;
            this.renderizarVuelos(); // Volver a mostrar todos los vuelos
            return;
        }

        this.busquedaActiva = true;
        const resultados = this.buscarEnVuelosActivos();
        this.mostrarResultadosBusqueda(resultados);
    }

    // Buscar en vuelos activos únicamente
    buscarEnVuelosActivos() {
        // Solo buscar en vuelos que están realmente activos (no creados ni completados)
        const vuelosActivos = this.vuelos.filter(vuelo => 
            vuelo.estado !== this.estadosVuelo.CREADO && 
            vuelo.estado !== this.estadosVuelo.COMPLETADO
        );

        return vuelosActivos.filter(vuelo => {
            switch (this.tipoBusqueda) {
                case 'piloto':
                    return (
                        vuelo.piloto.toLowerCase().includes(this.terminoBusqueda) ||
                        (vuelo.instructor && vuelo.instructor.toLowerCase().includes(this.terminoBusqueda)) ||
                        vuelo.pilotoRemolcador.toLowerCase().includes(this.terminoBusqueda)
                    );
                case 'planeador':
                    return vuelo.planeador.toLowerCase().includes(this.terminoBusqueda);
                case 'remolcador':
                    return vuelo.remolcador.toLowerCase().includes(this.terminoBusqueda);
                default:
                    return false;
            }
        });
    }

    // Mostrar resultados de búsqueda
    mostrarResultadosBusqueda(resultados) {
        const resultadosContainer = document.getElementById('resultadosBusqueda');
        
        if (resultados.length === 0) {
            resultadosContainer.innerHTML = `
                <div class="alert alert-warning">
                    <i class="bi bi-exclamation-triangle"></i>
                    No se encontraron vuelos activos que coincidan con "${this.terminoBusqueda}" en ${this.tipoBusqueda}
                </div>
            `;
        } else {
            let html = `
                <div class="alert alert-success">
                    <i class="bi bi-check-circle"></i>
                    Se encontraron ${resultados.length} vuelo(s) activo(s) que coinciden con la búsqueda
                </div>
                <div class="row g-2">
            `;
            
            resultados.forEach(vuelo => {
                const estadoBadge = this.getEstadoBadge(vuelo.estado);
                html += `
                    <div class="col-12">
                        <div class="card card-sm resultado-clickeable" data-vuelo-id="${vuelo.id}" style="cursor: pointer;">
                            <div class="card-body p-2">
                                <div class="row align-items-center">
                                    <div class="col-md-3">
                                        <small class="text-muted">Piloto:</small><br>
                                        <strong>${vuelo.piloto}</strong>
                                        ${vuelo.instructor ? `<br><small class="text-primary">Instructor: ${vuelo.instructor}</small>` : ''}
                                    </div>
                                    <div class="col-md-2">
                                        <small class="text-muted">Planeador:</small><br>
                                        <strong>${vuelo.planeador}</strong>
                                    </div>
                                    <div class="col-md-2">
                                        <small class="text-muted">Remolcador:</small><br>
                                        <strong>${vuelo.remolcador}</strong><br>
                                        <small class="text-info">${vuelo.pilotoRemolcador}</small>
                                    </div>
                                    <div class="col-md-3">
                                        <small class="text-muted">Horarios:</small><br>
                                        <small>Desp: ${vuelo.horarios.despegue || '-'}</small><br>
                                        <small>Corte: ${vuelo.horarios.corte || '-'}</small>
                                    </div>
                                    <div class="col-md-2 text-end">
                                        ${estadoBadge}
                                        <br><small class="text-success"><i class="bi bi-cursor-fill"></i> Click para resaltar</small>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                `;
            });
            
            html += '</div>';
            resultadosContainer.innerHTML = html;
        }

        // Agregar event listeners para clics en resultados (con delay para asegurar renderizado)
        setTimeout(() => {
            this.bindResultadosClickEvents();
        }, 100);
    }

    // Limpiar búsqueda
    limpiarBusqueda() {
        this.busquedaActiva = false;
        this.terminoBusqueda = '';
        document.getElementById('inputBusqueda').value = '';
        document.getElementById('buscarPiloto').checked = true;
        this.tipoBusqueda = 'piloto';
        
        const resultadosContainer = document.getElementById('resultadosBusqueda');
        resultadosContainer.innerHTML = `
            <div class="text-muted text-center py-3">
                <i class="bi bi-search"></i>
                <p class="mb-0 mt-2">Escriba algo para comenzar la búsqueda</p>
            </div>
        `;
        
        // Volver a renderizar todos los vuelos
        this.renderizarVuelos();
    }

    // Renderizar vuelos con filtro de búsqueda aplicado
    renderizarVuelosConFiltro(vuelosFiltrados) {
        const container = document.getElementById('vuelosActivos');
        
        if (vuelosFiltrados.length === 0) {
            container.innerHTML = `
                <div class="col-12">
                    <div class="alert alert-warning text-center">
                        <i class="bi bi-search"></i>
                        No hay vuelos activos que coincidan con la búsqueda
                    </div>
                </div>
            `;
            return;
        }

        // Aplicar la misma lógica de ordenamiento y vista que en renderizarVuelos
        const vuelosOrdenados = this.ordenarVuelos([...vuelosFiltrados]);
        
        // Renderizar según el modo de vista actual
        if (this.config.modoVista === 'tabla') {
            this.renderizarVistaTabla(container, vuelosOrdenados);
        } else if (this.config.modoVista === 'tarjetas') {
            this.renderizarVistaTarjetas(container, vuelosOrdenados);
        } else {
            this.renderizarVistaCompacta(container, vuelosOrdenados);
        }
        
        this.agregarEventListenersVuelos();
    }

    // Event listeners para clics en resultados de búsqueda
    bindResultadosClickEvents() {
        const resultadosClickeables = document.querySelectorAll('.resultado-clickeable');
        console.log('Binding click events to', resultadosClickeables.length, 'results');
        
        resultadosClickeables.forEach((resultado, index) => {
            resultado.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const vueloId = parseInt(e.currentTarget.dataset.vueloId);
                console.log('Clicked on result with vuelo ID:', vueloId);
                this.seleccionarVueloDesdeResultado(vueloId);
            });
            
            // Agregar indicador visual al hover
            resultado.addEventListener('mouseenter', function() {
                this.style.backgroundColor = '#f8f9fa';
            });
            
            resultado.addEventListener('mouseleave', function() {
                this.style.backgroundColor = '';
            });
        });
    }

    // Seleccionar vuelo desde resultado de búsqueda
    seleccionarVueloDesdeResultado(vueloId) {
        console.log('Selecting vuelo from search result:', vueloId);
        
        // Limpiar búsqueda
        this.limpiarBusqueda();
        
        // Cerrar modal de búsqueda
        const modalBusqueda = bootstrap.Modal.getInstance(document.getElementById('modalBusqueda'));
        if (modalBusqueda) {
            modalBusqueda.hide();
        }
        
        // Resaltar el vuelo en la vista principal
        this.resaltarVuelo(vueloId);
    }

    // Resaltar un vuelo específico en la vista principal
    resaltarVuelo(vueloId) {
        // Esperar un poco para que el modal se cierre y se renderice la vista
        setTimeout(() => {
            // Verificar que el vuelo esté visible con los filtros actuales
            const vuelo = this.vuelos.find(v => v.id === vueloId);
            if (!vuelo) return;
            
            // Verificar si el vuelo está en los filtros actuales
            const estadoVuelo = vuelo.estado;
            if (!this.config.filtrosEstado.has(estadoVuelo)) {
                // Mostrar notificación si el vuelo no es visible por los filtros
                this.mostrarNotificacion(
                    `El vuelo está oculto por los filtros de estado. Revise la configuración de filtros.`,
                    'warning'
                );
                return;
            }
            
            // Re-renderizar la vista para asegurar que está actualizada
            this.renderizarVuelos();
            
            // Esperar un poco más para el renderizado
            setTimeout(() => {
                // Buscar el elemento del vuelo en el DOM
                const vueloElement = document.querySelector(`[data-vuelo-id="${vueloId}"]`);
                if (vueloElement) {
                    // Remover cualquier resaltado previo
                    document.querySelectorAll('.vuelo-resaltado').forEach(el => {
                        el.classList.remove('vuelo-resaltado');
                    });
                    
                    // Agregar clase de resaltado
                    vueloElement.classList.add('vuelo-resaltado');
                    
                    // Scroll suave hacia el elemento
                    vueloElement.scrollIntoView({
                        behavior: 'smooth',
                        block: 'center'
                    });
                    
                    // Quitar el resaltado después de unos segundos
                    setTimeout(() => {
                        vueloElement.classList.remove('vuelo-resaltado');
                    }, 2000);
                    
                    // Mostrar notificación de éxito
                    this.mostrarNotificacion(
                        `Vuelo resaltado: ${vuelo.piloto} en ${vuelo.planeador}`,
                        'success'
                    );
                } else {
                    this.mostrarNotificacion(
                        `No se pudo localizar el vuelo en la vista actual`,
                        'warning'
                    );
                }
            }, 300);
        }, 500);
    }
}

// Inicializar el sistema cuando se carga la página
let sistemaVuelos;
document.addEventListener('DOMContentLoaded', () => {
    sistemaVuelos = new SistemaVuelos();
});
