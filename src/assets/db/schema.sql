CREATE TABLE usuario (
    id_usuario INTEGER PRIMARY KEY AUTOINCREMENT,
    nome VARCHAR(150) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    senha_hash TEXT NOT NULL,
    foto_perfil TEXT,
    data_nascimento DATE,
    criado_em DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE genero (
    id_genero INTEGER PRIMARY KEY AUTOINCREMENT,
    nome VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE usuario_genero (
    id_usuario INTEGER NOT NULL,
    id_genero INTEGER NOT NULL,

    PRIMARY KEY (id_usuario, id_genero),

    FOREIGN KEY (id_usuario)
        REFERENCES usuario(id_usuario)
        ON DELETE CASCADE,

    FOREIGN KEY (id_genero)
        REFERENCES genero(id_genero)
        ON DELETE CASCADE
);

CREATE TABLE livro (
    google_book_id VARCHAR(100) PRIMARY KEY,

    titulo VARCHAR(255) NOT NULL,
    subtitulo VARCHAR(255),
    descricao TEXT,

    autor VARCHAR(255),
    editora VARCHAR(255),

    data_publicacao DATE,

    thumbnail TEXT,
    idioma VARCHAR(20),

    paginas INTEGER,

    avaliacao_media DECIMAL(3,2)
);

CREATE TABLE livro_genero (
    google_book_id VARCHAR(100) NOT NULL,
    id_genero INTEGER NOT NULL,

    PRIMARY KEY (google_book_id, id_genero),

    FOREIGN KEY (google_book_id)
        REFERENCES livro(google_book_id)
        ON DELETE CASCADE,

    FOREIGN KEY (id_genero)
        REFERENCES genero(id_genero)
        ON DELETE CASCADE
);

CREATE TABLE colecao (
    id_colecao INTEGER PRIMARY KEY AUTOINCREMENT,

    id_usuario INTEGER NOT NULL,

    nome VARCHAR(150) NOT NULL,

    descricao TEXT,

    /*
        SISTEMA
        PERSONALIZADA
    */
    tipo VARCHAR(30) NOT NULL,

    /*
        ATIVA
        PENDENTE
        CONCLUIDA
        INTERROMPIDA
    */
    categoria_sistema VARCHAR(30),

    criada_em DATETIME DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (id_usuario)
        REFERENCES usuario(id_usuario)
        ON DELETE CASCADE
);

CREATE TABLE colecao_livro (
    id_colecao_livro INTEGER PRIMARY KEY AUTOINCREMENT,

    id_colecao INTEGER NOT NULL,
    google_book_id VARCHAR(100) NOT NULL,

    adicionado_em DATETIME DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (id_colecao)
        REFERENCES colecao(id_colecao)
        ON DELETE CASCADE,

    FOREIGN KEY (google_book_id)
        REFERENCES livro(google_book_id)
        ON DELETE CASCADE,

    UNIQUE(id_colecao, google_book_id)
);

CREATE TRIGGER criar_colecoes_sistema_usuario
AFTER INSERT ON usuario
BEGIN
    INSERT INTO colecao (id_usuario, nome, descricao, tipo, categoria_sistema)
    VALUES
        (NEW.id_usuario, 'Ativa', 'Livros que estao em leitura.', 'SISTEMA', 'ATIVA'),
        (NEW.id_usuario, 'Pendente', 'Livros guardados para ler depois.', 'SISTEMA', 'PENDENTE'),
        (NEW.id_usuario, 'Concluida', 'Livros ja terminados.', 'SISTEMA', 'CONCLUIDA'),
        (NEW.id_usuario, 'Interrompida', 'Livros pausados ou abandonados.', 'SISTEMA', 'INTERROMPIDA');
END;

CREATE TABLE avaliacao (
    id_avaliacao INTEGER PRIMARY KEY AUTOINCREMENT,

    id_usuario INTEGER NOT NULL,
    google_book_id VARCHAR(100) NOT NULL,

    nota INTEGER NOT NULL CHECK (nota BETWEEN 1 AND 5),

    titulo VARCHAR(255),

    resenha TEXT,

    criada_em DATETIME DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (id_usuario)
        REFERENCES usuario(id_usuario)
        ON DELETE CASCADE,

    FOREIGN KEY (google_book_id)
        REFERENCES livro(google_book_id)
        ON DELETE CASCADE
);

CREATE TABLE imagem_avaliacao (
    id_imagem INTEGER PRIMARY KEY AUTOINCREMENT,

    id_avaliacao INTEGER NOT NULL,

    url_imagem TEXT NOT NULL,

    FOREIGN KEY (id_avaliacao)
        REFERENCES avaliacao(id_avaliacao)
        ON DELETE CASCADE
);
