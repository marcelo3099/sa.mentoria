import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';

const JWT_SECRET = process.env.JWT_SECRET || 'sua_chave_secreta_super_segura_aqui';

export const register = async (req, res) => {
  try {
    const { email, password, name } = req.body;

    if (!email || !password || !name) {
      return res.status(400).json({
        erro: 'Email, senha e nome são obrigatórios'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        erro: 'A senha deve ter pelo menos 6 caracteres'
      });
    }

    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(409).json({
        erro: 'Este email já está cadastrado'
      });
    }

    const user = await User.create({ email, password, name });

    const token = jwt.sign(
      { id: user.id, email: user.email },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    const { password: _, ...userWithoutPassword } = user.toJSON();

    return res.status(201).json({
      mensagem: 'Usuário cadastrado com sucesso!',
      user: userWithoutPassword,
      token
    });
  } catch (error) {
    console.error('Erro no registro:', error);
    return res.status(400).json({
      erro: 'Erro ao cadastrar usuário',
      detalhes: error.message
    });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        erro: 'Email e senha são obrigatórios'
      });
    }

    const user = await User.findOne({ where: { email } });

    if (!user) {
      return res.status(401).json({
        erro: 'Email ou senha inválidos'
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        erro: 'Email ou senha inválidos'
      });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    const { password: _, ...userWithoutPassword } = user.toJSON();

    return res.status(200).json({
      mensagem: 'Login realizado com sucesso!',
      user: userWithoutPassword,
      token
    });
  } catch (error) {
    console.error('Erro no login:', error);
    return res.status(400).json({
      erro: 'Erro ao fazer login',
      detalhes: error.message
    });
  }
};

export const getProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findByPk(userId);

    if (!user) {
      return res.status(404).json({
        erro: 'Usuário não encontrado'
      });
    }

    const { password: _, ...userWithoutPassword } = user.toJSON();

    return res.status(200).json({
      user: userWithoutPassword
    });
  } catch (error) {
    console.error('Erro ao buscar perfil:', error);
    return res.status(400).json({
      erro: 'Erro ao buscar perfil',
      detalhes: error.message
    });
  }
};

export const getAllUsers = async (req, res) => {
  try {
    const users = await User.findAll({ attributes: { exclude: ['password'] } });

    return res.status(200).json({
      count: users.length,
      users
    });
  } catch (error) {
    console.error('Erro ao buscar usuários:', error);
    return res.status(400).json({
      erro: 'Erro ao buscar usuários',
      detalhes: error.message
    });
  }
};
