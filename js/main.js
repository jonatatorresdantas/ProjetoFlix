// Sistema de Preview de Vídeos Estilo Netflix para JonataFlix
class JonataFlixPlayer {
    constructor() {
        this.hoverTimeout = null;
        this.loadingVideos = new Set();
        this.loadedVideos = new Set();
        this.hoverDelay = 500; // Delay antes de iniciar o vídeo (500ms)
        
        this.init();
    }
    
    init() {
        this.bindEvents();
        this.preloadFirstVideo();
    }
    
    bindEvents() {
        const movieCards = document.querySelectorAll('.movie-card');
        
        movieCards.forEach(card => {
            // Mouse enter - iniciar processo de loading do vídeo
            card.addEventListener('mouseenter', (e) => {
                this.handleMouseEnter(e.currentTarget);
            });
            
            // Mouse leave - parar vídeo e voltar para imagem
            card.addEventListener('mouseleave', (e) => {
                this.handleMouseLeave(e.currentTarget);
            });
            
            // Adicionar tabindex para navegação por teclado
            card.setAttribute('tabindex', '0');
            
            // Eventos de teclado para acessibilidade
            card.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    this.handleMouseEnter(e.currentTarget);
                }
            });
            
            card.addEventListener('keyup', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    setTimeout(() => {
                        this.handleMouseLeave(e.currentTarget);
                    }, 2000); // Auto-hide após 2 segundos no teclado
                }
            });
        });
    }
    
    handleMouseEnter(card) {
        // Limpar timeout anterior se existir
        if (this.hoverTimeout) {
            clearTimeout(this.hoverTimeout);
        }
        
        // Adicionar delay antes de iniciar o vídeo
        this.hoverTimeout = setTimeout(() => {
            this.showVideo(card);
        }, this.hoverDelay);
    }
    
    handleMouseLeave(card) {
        // Cancelar timeout se ainda não foi executado
        if (this.hoverTimeout) {
            clearTimeout(this.hoverTimeout);
            this.hoverTimeout = null;
        }
        
        this.hideVideo(card);
    }
    
    async showVideo(card) {
        const video = card.querySelector('.trailer-video');
        const img = card.querySelector('.poster-img');
        const videoUrl = card.dataset.video;
        
        if (!video || !img || !videoUrl) return;
        
        try {
            // Se o vídeo ainda não foi carregado
            if (!this.loadedVideos.has(videoUrl)) {
                // Mostrar loading state
                card.classList.add('loading');
                this.loadingVideos.add(videoUrl);
                
                // Carregar o vídeo
                await this.loadVideo(video, videoUrl);
                
                // Marcar como carregado
                this.loadedVideos.add(videoUrl);
                this.loadingVideos.delete(videoUrl);
                card.classList.remove('loading');
            }
            
            // Verificar se ainda está em hover antes de mostrar
            if (card.matches(':hover') || card.matches(':focus')) {
                // Esconder imagem e mostrar vídeo
                img.classList.add('d-none');
                video.classList.remove('d-none');
                
                // Adicionar classe para indicar que o vídeo foi carregado
                card.classList.add('video-loaded');
                
                // Reproduzir vídeo
                const playPromise = video.play();
                
                if (playPromise !== undefined) {
                    playPromise.catch(error => {
                        console.warn('Autoplay foi bloqueado pelo navegador:', error);
                        // Se autoplay falhar, ainda mostra o vídeo pausado
                    });
                }
            }
            
        } catch (error) {
            console.error('Erro ao carregar vídeo:', error);
            card.classList.remove('loading');
            this.showError(card);
        }
    }
    
    hideVideo(card) {
        const video = card.querySelector('.trailer-video');
        const img = card.querySelector('.poster-img');
        
        if (!video || !img) return;
        
        // Pausar vídeo
        video.pause();
        video.currentTime = 0; // Voltar ao início
        
        // Mostrar imagem e esconder vídeo
        video.classList.add('d-none');
        img.classList.remove('d-none');
        
        // Remover classe de vídeo carregado
        card.classList.remove('video-loaded');
        card.classList.remove('loading');
    }
    
    loadVideo(videoElement, url) {
        return new Promise((resolve, reject) => {
            const timeoutId = setTimeout(() => {
                reject(new Error('Timeout ao carregar vídeo'));
            }, 10000); // Timeout de 10 segundos
            
            const handleCanPlay = () => {
                clearTimeout(timeoutId);
                videoElement.removeEventListener('canplay', handleCanPlay);
                videoElement.removeEventListener('error', handleError);
                resolve();
            };
            
            const handleError = (error) => {
                clearTimeout(timeoutId);
                videoElement.removeEventListener('canplay', handleCanPlay);
                videoElement.removeEventListener('error', handleError);
                reject(error);
            };
            
            videoElement.addEventListener('canplay', handleCanPlay);
            videoElement.addEventListener('error', handleError);
            
            // Definir source do vídeo
            videoElement.src = url;
            videoElement.load();
        });
    }
    
    showError(card) {
        const video = card.querySelector('.trailer-video');
        const img = card.querySelector('.poster-img');
        
        // Criar elemento de erro se não existir
        let errorElement = card.querySelector('.error-state');
        if (!errorElement) {
            errorElement = document.createElement('div');
            errorElement.className = 'error-state';
            errorElement.textContent = 'Erro ao carregar preview';
            card.appendChild(errorElement);
        }
        
        // Mostrar erro temporariamente
        img.classList.add('d-none');
        video.classList.add('d-none');
        errorElement.classList.remove('d-none');
        
        setTimeout(() => {
            errorElement.classList.add('d-none');
            img.classList.remove('d-none');
        }, 2000);
    }
    
    preloadFirstVideo() {
        // Pré-carrega o primeiro vídeo para melhor experiência
        const firstCard = document.querySelector('.movie-card');
        if (firstCard) {
            const videoUrl = firstCard.dataset.video;
            const video = firstCard.querySelector('.trailer-video');
            
            if (videoUrl && video && !this.loadedVideos.has(videoUrl)) {
                this.loadVideo(video, videoUrl)
                    .then(() => {
                        this.loadedVideos.add(videoUrl);
                        console.log('Primeiro vídeo pré-carregado com sucesso');
                    })
                    .catch(error => {
                        console.warn('Erro ao pré-carregar primeiro vídeo:', error);
                    });
            }
        }
    }
    
    // Método para limpar recursos quando necessário
    cleanup() {
        const videos = document.querySelectorAll('.trailer-video');
        videos.forEach(video => {
            video.pause();
            video.currentTime = 0;
            video.src = '';
        });
        
        this.loadedVideos.clear();
        this.loadingVideos.clear();
        
        if (this.hoverTimeout) {
            clearTimeout(this.hoverTimeout);
        }
    }
    
    // Método para verificar se device é mobile
    isMobile() {
        return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    }
    
    // Método para ajustar comportamento em mobile
    adjustForMobile() {
        if (this.isMobile()) {
            // Em mobile, reduz o delay e adiciona touch events
            this.hoverDelay = 300;
            
            const movieCards = document.querySelectorAll('.movie-card');
            movieCards.forEach(card => {
                card.addEventListener('touchstart', (e) => {
                    this.handleMouseEnter(e.currentTarget);
                });
                
                card.addEventListener('touchend', (e) => {
                    setTimeout(() => {
                        this.handleMouseLeave(e.currentTarget);
                    }, 1500); // Auto-hide após 1.5s no mobile
                });
            });
        }
    }
}

// Função para detectar suporte a autoplay
function detectAutoplaySupport() {
    return new Promise(resolve => {
        const video = document.createElement('video');
        video.muted = true;
        video.autoplay = true;
        video.src = 'data:video/mp4;base64,AAAAHGZ0eXBpc29tAAACAGlzb21pc28ybXA0MQAAAAhmcmVlAAAAGm1kYXQAAAGzABAHAAABthADAowdbb9/AAAC6W1vb3YAAABsbXZoZAAAAAB8JbCAfCWwgAAAA+gAAAAAAAEAAAEAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIAAAIVdHJhawAAAFx0a2hkAAAAD3wlsIB8JbCAAAAAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAQAAAAAALAAAACgAAAAAAJGVkdHMAAAAcZWxzdAAAAAAAAAABAAAAAQAACgAAAAABAAAAAAEFbWVkaWEAAAAgbWRoZAAAAAB8JbCAfCWwgAAAA+gAAAAAVcQAAAAAAC1oZGxyAAAAAAAAAAB2aWRlAAAAAAAAAAAAAAAAVmlkZW9IYW5kbGVyAAAAAadtaW5mAAAAFHZtaGQAAAABAAAAAAAAAAAAAAAkZGluZgAAABxkcmVmAAAAAAAAAAEAAAAMdXJsIAAAAAEAAAFzc3RibAAAALNzdHNkAAAAAAAAAAEAAACjYXZjMQAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAALACgBkAABIAAAASAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGP//AAAALWF2Y0MBQsAN/+EAFWdCwA3ZAsTsBEAAAPpAADqYA8UKkgEABWjLg8sgAAAAHHV1aWRraEDyXyRPxbo5pRvPAyPzAAAAAAAAABhzdHRzAAAAAAAAAAEAAAAeAAAD6QAAABRzdHNzAAAAAAAAAAEAAAABAAAAHHN0c2MAAAAAAAAAAQAAAAEAAAABAAAAAQAAAIxzdHN6AAAAAAAAAAAAAAAeAAADDwAAAAsAAAALAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAA';
        
        const checkAutoplay = () => {
            resolve(!video.paused);
        };
        
        video.addEventListener('play', checkAutoplay);
        video.addEventListener('loadstart', checkAutoplay);
        
        document.body.appendChild(video);
        
        setTimeout(() => {
            if (document.body.contains(video)) {
                document.body.removeChild(video);
            }
            resolve(false);
        }, 1000);
    });
}

// Inicializar quando o DOM estiver pronto
document.addEventListener('DOMContentLoaded', () => {
    const player = new JonataFlixPlayer();
    
    // Ajustar comportamento para mobile
    player.adjustForMobile();
    
    // Detectar suporte a autoplay
    detectAutoplaySupport().then(supported => {
        if (!supported) {
            console.warn('Autoplay não é suportado neste navegador');
        }
    });
    
    // Cleanup quando a página for fechada
    window.addEventListener('beforeunload', () => {
        player.cleanup();
    });
    
    // Pausar vídeos quando a página não estiver visível
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            const playingVideos = document.querySelectorAll('.trailer-video:not(.d-none)');
            playingVideos.forEach(video => {
                video.pause();
            });
        }
    });
    
    // Log de inicialização
    console.log('JonataFlix Player inicializado com sucesso! 🎬');
});

// Função utilitária para adicionar novos filmes dinamicamente
function addMovieCard(container, movieData) {
    const movieCard = document.createElement('div');
    movieCard.className = 'col-md-3 mb-4';
    movieCard.innerHTML = `
        <div class="movie-card" 
             data-video="${movieData.videoUrl}"
             data-title="${movieData.title}">
            <img src="${movieData.posterUrl}" class="poster-img img-fluid rounded shadow" alt="${movieData.title}">
            <video class="trailer-video d-none" muted loop preload="none"></video>
            <div class="movie-info">
                <h5>${movieData.title}</h5>
                <p>${movieData.genre} • ${movieData.year}</p>
            </div>
        </div>
    `;
    
    container.appendChild(movieCard);
    
    // Re-inicializar eventos para o novo card
    const newCard = movieCard.querySelector('.movie-card');
    const player = window.jonataFlixPlayer || new JonataFlixPlayer();
    
    newCard.addEventListener('mouseenter', (e) => {
        player.handleMouseEnter(e.currentTarget);
    });
    
    newCard.addEventListener('mouseleave', (e) => {
        player.handleMouseLeave(e.currentTarget);
    });
}

// Tornar algumas funções globais para uso externo
window.JonataFlixPlayer = JonataFlixPlayer;
window.addMovieCard = addMovieCard;