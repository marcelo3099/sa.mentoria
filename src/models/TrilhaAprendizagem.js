import { DataTypes } from 'sequelize';
import sequelize from '../config/sequelize.js';

const TrilhaAprendizagem = sequelize.define('TrilhaAprendizagem', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  titulo: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      len: [3, 150]
    }
  },
  descricao: {
    type: DataTypes.TEXT,
    allowNull: false,
    validate: {
      len: [10, 2000]
    }
  },
  topico: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      len: [3, 100]
    }
  },
  etapas: {
    type: DataTypes.JSON,
    allowNull: false,
    validate: {
      validateEtapas(value) {
        if (!Array.isArray(value) || value.length === 0) {
          throw new Error('A trilha deve ter pelo menos uma etapa');
        }
        value.forEach((etapa) => {
          if (
            typeof etapa.ordem !== 'number' ||
            typeof etapa.titulo !== 'string' ||
            typeof etapa.descricao !== 'string' ||
            typeof etapa.habilidade !== 'string'
          ) {
            throw new Error('Cada etapa deve ter ordem, titulo, descricao e habilidade');
          }
        });
      }
    }
  },
  diagnosticoRespondido: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false
  },
  diagnosticoResultado: {
    type: DataTypes.JSON,
    allowNull: true
  },
  createdAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: 'trilhas_aprendizagem',
  timestamps: false
});

export default TrilhaAprendizagem;
