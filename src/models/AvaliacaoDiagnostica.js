import { DataTypes } from 'sequelize';
import sequelize from '../config/sequelize.js';

const AvaliacaoDiagnostica = sequelize.define('AvaliacaoDiagnostica', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  enunciado: {
    type: DataTypes.TEXT,
    allowNull: false,
    validate: {
      len: [10, 2000]
    }
  },
  opcoes: {
    type: DataTypes.JSON,
    allowNull: false,
    validate: {
      validateOpcoes(value) {
        if (!Array.isArray(value) || value.length !== 4) {
          throw new Error('Deve ter exatamente 4 opções');
        }
        if (value.some(opcao => typeof opcao !== 'string' || opcao.trim().length === 0)) {
          throw new Error('Todas as opções devem ser strings não-vazias');
        }
      }
    }
  },
  correta: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      min: 0,
      max: 3,
      isIn: [[0, 1, 2, 3]]
    }
  },
  topico: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      len: [3, 100]
    }
  },
  habilidade: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      len: [3, 100]
    }
  },
  dificuldade: {
    type: DataTypes.ENUM('iniciante', 'intermediario', 'avancado'),
    allowNull: false,
    defaultValue: 'intermediario'
  },
  explicacao: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  trilhaAprendizagemId: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  tipo: {
    type: DataTypes.ENUM('diagnostica', 'progresso'),
    allowNull: false,
    defaultValue: 'diagnostica'
  },
  etapaOrdem: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  resposta: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  createdAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: 'avaliacoes_diagnosticas',
  timestamps: false
});

export default AvaliacaoDiagnostica;
