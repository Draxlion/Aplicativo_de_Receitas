# Como Popular o Banco de Dados

Se a busca não está retornando receitas, é porque o banco de dados está vazio.

## Passo a Passo:

### 1. Certifique-se de que o banco existe
Execute o schema primeiro (cria as tabelas):
```bash
mysql -u root -p receitas_app < backend/database/schema.sql
```

### 2. Execute o seed.sql para inserir receitas
```bash
mysql -u root -p receitas_app < backend/database/seed.sql
```

### 3. Ou execute no MySQL diretamente:
```sql
USE receitas_app;
SOURCE backend/database/seed.sql;
```

### 4. Verifique se as receitas foram inseridas:
```sql
USE receitas_app;
SELECT COUNT(*) as total_receitas FROM receitas;
SELECT titulo FROM receitas LIMIT 5;
```

Se aparecer pelo menos 13 receitas, está tudo certo!

## Receitas que devem estar no banco:
- Salada Caesar Tradicional
- Salmão Grelhado com Vegetais
- Risotto de Cogumelos
- Smoothie Verde Detox
- Frango Assado com Ervas
- Risoto Cremoso de Frango com Batata e Requeijão
- Macarrão à Carbonara
- Frango ao Molho de Tomate com Queijo
- Omelete com Tomate e Queijo
- Lasanha de Frango
- Frango Grelhado com Molho de Tomate
- Macarrão com Frango e Queijo
- Frittata de Tomate e Queijo
