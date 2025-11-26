USE receitas_app;

INSERT IGNORE INTO ingredientes (nome) VALUES
  ('alface'),('parmesão'),('croutons'),('molho caesar'),
  ('salmão'),('brócolis'),('abobrinha'),('azeite'),
  ('arroz arbóreo'),('cogumelos'),('vinho branco'),
  ('frango'),('alecrim'),('tomilho'),('alho'),('queijo'),('tomate'),('massa'),('ovos'),('sal'),
  ('arroz'),('batata'),('leite'),('óleo'),('ovo'),('requeijão'),
  ('quinoa'),('pimentão'),('cebola'),('manjericão'),('azeitona'),('limão'),('pimenta'),('salsa'),
  ('couve-flor'),('cenoura'),('abóbora'),('coco'),('grão-de-bico'),('ervilha'),('milho'),('orégano'),
  ('batata doce'),('berinjela'),('espinafre'),('rucula'),('pepino'),('vinagrete'),('gengibre'),('cúrcuma');

INSERT IGNORE INTO receitas (titulo, descricao, tempo_preparo, tipo, restricao) VALUES
  ('Salada Caesar Tradicional', 'Clássica com molho caesar caseiro', 15, 'salada', 'nenhuma'),
  ('Salmão Grelhado com Vegetais', 'Salmão com legumes ao azeite', 25, 'prato principal', 'nenhuma'),
  ('Risotto de Cogumelos', 'Risoto cremoso com vinho branco', 35, 'prato principal', 'sem lactose'),
  ('Smoothie Verde Detox', 'Bebida refrescante de folhas verdes', 5, 'bebida', 'vegano'),
  ('Frango Assado com Ervas', 'Frango assado com alecrim e tomilho', 60, 'prato principal', 'nenhuma'),
  ('Risoto Cremoso de Frango com Batata e Requeijão', 'Risoto cremoso preparado com leite, frango, batata, requeijão e ovo. Uma receita completa que utiliza todos os ingredientes disponíveis!', 50, 'prato principal', 'nenhuma'),
  ('Macarrão à Carbonara', 'Massa italiana cremosa com ovos, queijo parmesão e bacon. Um clássico da culinária italiana!', 20, 'prato principal', 'nenhuma'),
  ('Frango ao Molho de Tomate com Queijo', 'Frango suculento coberto com molho de tomate caseiro e queijo derretido. Simples e delicioso!', 35, 'prato principal', 'nenhuma'),
  ('Omelete com Tomate e Queijo', 'Omelete fofo recheado com tomate fresco e queijo derretido. Perfeito para o café da manhã!', 10, 'prato principal', 'nenhuma'),
  ('Lasanha de Frango', 'Lasanha cremosa com camadas de massa, frango desfiado, molho de tomate e queijo. Uma refeição completa e saborosa!', 60, 'prato principal', 'nenhuma'),
  ('Frango Grelhado com Molho de Tomate', 'Peito de frango grelhado servido com molho de tomate fresco. Leve e nutritivo!', 25, 'prato principal', 'nenhuma'),
  ('Macarrão com Frango e Queijo', 'Macarrão ao sugo com pedaços de frango temperado e queijo ralado. Uma combinação clássica!', 30, 'prato principal', 'nenhuma'),
  ('Frittata de Tomate e Queijo', 'Torta italiana de ovos com tomate e queijo, assada no forno. Ideal para qualquer refeição!', 25, 'prato principal', 'nenhuma'),
  ('Risoto Vegetariano com Legumes', 'Risoto cremoso e colorido com legumes frescos. Uma receita vegetariana completa e nutritiva!', 40, 'prato principal', 'vegetariano'),
  ('Salada Mediterrânea Vegetariana', 'Salada fresca com legumes mediterrâneos, azeitonas e manjericão. Leve e saborosa!', 15, 'salada', 'vegetariano'),
  ('Omelete Vegetariano com Legumes', 'Omelete fofo recheado com legumes frescos e ervas. Perfeita para qualquer refeição!', 15, 'prato principal', 'vegetariano'),
  ('Torta de Legumes Assada', 'Torta nutritiva e deliciosa feita com legumes assados e temperos. Uma refeição vegetariana completa!', 50, 'prato principal', 'vegetariano'),
  ('Salada de Quinoa Vegana', 'Salada completa e nutritiva com quinoa, legumes e molho vegano. Rico em proteínas vegetais!', 20, 'salada', 'vegano'),
  ('Curry de Legumes Vegano', 'Curry aromático e cremoso com legumes e especiarias. Uma explosão de sabores veganos!', 35, 'prato principal', 'vegano'),
  ('Hambúrguer de Grão-de-bico Vegano', 'Hambúrguer vegano saboroso feito com grão-de-bico e temperos. Nutritivo e delicioso!', 45, 'prato principal', 'vegano'),
  ('Bowl Vegano de Abóbora e Quinoa', 'Bowl colorido e nutritivo com abóbora assada, quinoa e vegetais. Perfeito para uma refeição vegana completa!', 30, 'prato principal', 'vegano'),
  ('Salmão Grelhado com Quinoa', 'Salmão grelhado servido com quinoa e legumes. Receita sem glúten e super nutritiva!', 25, 'prato principal', 'sem glúten'),
  ('Frango com Batata Doce Assada', 'Frango temperado com batata doce assada. Uma receita sem glúten, saudável e saborosa!', 45, 'prato principal', 'sem glúten'),
  ('Salada Caesar Sem Glúten', 'Salada Caesar clássica adaptada sem glúten, com croutons sem glúten e molho especial!', 20, 'salada', 'sem glúten'),
  ('Risoto de Legumes Sem Glúten', 'Risoto cremoso de arroz com legumes frescos. Naturalmente sem glúten e delicioso!', 40, 'prato principal', 'sem glúten');

-- Relacionamentos
INSERT IGNORE INTO receita_ingredientes (receita_id, ingrediente_id)
  SELECT (SELECT receita_id FROM receitas WHERE titulo='Salada Caesar Tradicional'),
         ingrediente_id FROM ingredientes WHERE nome IN ('alface','parmesão','croutons','molho caesar');

INSERT IGNORE INTO receita_ingredientes (receita_id, ingrediente_id)
  SELECT (SELECT receita_id FROM receitas WHERE titulo='Salmão Grelhado com Vegetais'),
         ingrediente_id FROM ingredientes WHERE nome IN ('salmão','brócolis','abobrinha','azeite');

INSERT IGNORE INTO receita_ingredientes (receita_id, ingrediente_id)
  SELECT (SELECT receita_id FROM receitas WHERE titulo='Risotto de Cogumelos'),
         ingrediente_id FROM ingredientes WHERE nome IN ('arroz arbóreo','cogumelos','parmesão','vinho branco');

INSERT IGNORE INTO receita_ingredientes (receita_id, ingrediente_id)
  SELECT (SELECT receita_id FROM receitas WHERE titulo='Smoothie Verde Detox'),
         ingrediente_id FROM ingredientes WHERE nome IN ('alface','azeite');

INSERT IGNORE INTO receita_ingredientes (receita_id, ingrediente_id)
  SELECT (SELECT receita_id FROM receitas WHERE titulo='Frango Assado com Ervas'),
         ingrediente_id FROM ingredientes WHERE nome IN ('frango','alecrim','tomilho','alho','sal');

INSERT IGNORE INTO receita_ingredientes (receita_id, ingrediente_id)
  SELECT (SELECT receita_id FROM receitas WHERE titulo='Risoto Cremoso de Frango com Batata e Requeijão'),
         ingrediente_id FROM ingredientes WHERE nome IN ('arroz','frango','batata','leite','óleo','ovo','requeijão');

INSERT IGNORE INTO receita_ingredientes (receita_id, ingrediente_id)
  SELECT (SELECT receita_id FROM receitas WHERE titulo='Macarrão à Carbonara'),
         ingrediente_id FROM ingredientes WHERE nome IN ('massa','ovos','queijo','alho','sal');

INSERT IGNORE INTO receita_ingredientes (receita_id, ingrediente_id)
  SELECT (SELECT receita_id FROM receitas WHERE titulo='Frango ao Molho de Tomate com Queijo'),
         ingrediente_id FROM ingredientes WHERE nome IN ('frango','tomate','queijo','alho','sal','óleo');

INSERT IGNORE INTO receita_ingredientes (receita_id, ingrediente_id)
  SELECT (SELECT receita_id FROM receitas WHERE titulo='Omelete com Tomate e Queijo'),
         ingrediente_id FROM ingredientes WHERE nome IN ('ovos','tomate','queijo','sal','óleo');

INSERT IGNORE INTO receita_ingredientes (receita_id, ingrediente_id)
  SELECT (SELECT receita_id FROM receitas WHERE titulo='Lasanha de Frango'),
         ingrediente_id FROM ingredientes WHERE nome IN ('massa','frango','tomate','queijo','alho','sal','óleo');

INSERT IGNORE INTO receita_ingredientes (receita_id, ingrediente_id)
  SELECT (SELECT receita_id FROM receitas WHERE titulo='Frango Grelhado com Molho de Tomate'),
         ingrediente_id FROM ingredientes WHERE nome IN ('frango','tomate','alho','sal','óleo');

INSERT IGNORE INTO receita_ingredientes (receita_id, ingrediente_id)
  SELECT (SELECT receita_id FROM receitas WHERE titulo='Macarrão com Frango e Queijo'),
         ingrediente_id FROM ingredientes WHERE nome IN ('massa','frango','tomate','queijo','alho','sal','óleo');

INSERT IGNORE INTO receita_ingredientes (receita_id, ingrediente_id)
  SELECT (SELECT receita_id FROM receitas WHERE titulo='Frittata de Tomate e Queijo'),
         ingrediente_id FROM ingredientes WHERE nome IN ('ovos','tomate','queijo','sal','óleo');

-- Receitas Vegetarianas
INSERT IGNORE INTO receita_ingredientes (receita_id, ingrediente_id)
  SELECT (SELECT receita_id FROM receitas WHERE titulo='Risoto Vegetariano com Legumes'),
         ingrediente_id FROM ingredientes WHERE nome IN ('arroz arbóreo','cogumelos','pimentão','abobrinha','cebola','alho','azeite','queijo','sal');

INSERT IGNORE INTO receita_ingredientes (receita_id, ingrediente_id)
  SELECT (SELECT receita_id FROM receitas WHERE titulo='Salada Mediterrânea Vegetariana'),
         ingrediente_id FROM ingredientes WHERE nome IN ('alface','tomate','pimentão','azeitona','cebola','manjericão','azeite','vinagrete','sal');

INSERT IGNORE INTO receita_ingredientes (receita_id, ingrediente_id)
  SELECT (SELECT receita_id FROM receitas WHERE titulo='Omelete Vegetariano com Legumes'),
         ingrediente_id FROM ingredientes WHERE nome IN ('ovos','tomate','pimentão','cebola','espinafre','queijo','sal','óleo','orégano');

INSERT IGNORE INTO receita_ingredientes (receita_id, ingrediente_id)
  SELECT (SELECT receita_id FROM receitas WHERE titulo='Torta de Legumes Assada'),
         ingrediente_id FROM ingredientes WHERE nome IN ('batata','cenoura','abobrinha','pimentão','cebola','ovos','queijo','alho','azeite','sal','orégano');

-- Receitas Veganas
INSERT IGNORE INTO receita_ingredientes (receita_id, ingrediente_id)
  SELECT (SELECT receita_id FROM receitas WHERE titulo='Salada de Quinoa Vegana'),
         ingrediente_id FROM ingredientes WHERE nome IN ('quinoa','tomate','pimentão','pepino','cebola','azeite','limão','sal','salsa');

INSERT IGNORE INTO receita_ingredientes (receita_id, ingrediente_id)
  SELECT (SELECT receita_id FROM receitas WHERE titulo='Curry de Legumes Vegano'),
         ingrediente_id FROM ingredientes WHERE nome IN ('batata','cenoura','abobrinha','pimentão','cebola','coco','gengibre','cúrcuma','alho','azeite','sal');

INSERT IGNORE INTO receita_ingredientes (receita_id, ingrediente_id)
  SELECT (SELECT receita_id FROM receitas WHERE titulo='Hambúrguer de Grão-de-bico Vegano'),
         ingrediente_id FROM ingredientes WHERE nome IN ('grão-de-bico','cebola','alho','cenoura','salsa','cúrcuma','pimenta','óleo','sal');

INSERT IGNORE INTO receita_ingredientes (receita_id, ingrediente_id)
  SELECT (SELECT receita_id FROM receitas WHERE titulo='Bowl Vegano de Abóbora e Quinoa'),
         ingrediente_id FROM ingredientes WHERE nome IN ('abóbora','quinoa','brócolis','espinafre','cebola','azeite','limão','sal','gengibre');

-- Receitas Sem Glúten
INSERT IGNORE INTO receita_ingredientes (receita_id, ingrediente_id)
  SELECT (SELECT receita_id FROM receitas WHERE titulo='Salmão Grelhado com Quinoa'),
         ingrediente_id FROM ingredientes WHERE nome IN ('salmão','quinoa','brócolis','abobrinha','azeite','limão','alho','sal','pimenta');

INSERT IGNORE INTO receita_ingredientes (receita_id, ingrediente_id)
  SELECT (SELECT receita_id FROM receitas WHERE titulo='Frango com Batata Doce Assada'),
         ingrediente_id FROM ingredientes WHERE nome IN ('frango','batata doce','pimentão','cebola','alho','azeite','alecrim','sal','pimenta');

INSERT IGNORE INTO receita_ingredientes (receita_id, ingrediente_id)
  SELECT (SELECT receita_id FROM receitas WHERE titulo='Salada Caesar Sem Glúten'),
         ingrediente_id FROM ingredientes WHERE nome IN ('alface','rucula','pepino','tomate','cebola','azeite','limão','sal','pimenta');

INSERT IGNORE INTO receita_ingredientes (receita_id, ingrediente_id)
  SELECT (SELECT receita_id FROM receitas WHERE titulo='Risoto de Legumes Sem Glúten'),
         ingrediente_id FROM ingredientes WHERE nome IN ('arroz arbóreo','cogumelos','pimentão','abobrinha','cebola','alho','azeite','vinho branco','sal','manjericão');
